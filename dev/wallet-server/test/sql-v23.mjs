// PGlite-test av v23 (Wallet som tillval i appen) ovanpå v22
import { readFileSync } from "node:fs";
import { setup22 } from "./sql-v22.mjs";
import { fingerprints, PROD } from "./prod/build.mjs";
export async function setup23() {
  const { db, sql } = await setup22(); await db.exec(sql);
  return { db, sql: readFileSync("/home/claude/tappass/supabase_migration_v23_wallet_tillval.sql", "utf8") };
}
if (process.argv[1].endsWith("sql-v23.mjs")) {
const { db, sql } = await setup23();
let ok = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? ok++ : fail++; console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`); };
const val = async (q, p = []) => Object.values((await db.query(q, p)).rows[0])[0];
const err = async (q, p = []) => { try { await db.query(q, p); return null; } catch (e) { return e.message; } };
const as = async (role, q, p = []) => { await db.exec(`set role ${role}`); try { return await val(q, p); } finally { await db.exec("reset role"); } };
const svc = (q, p) => as("service_role", q, p), anon = (q, p) => as("anon", q, p);
const fp0 = await fingerprints(db);
await db.exec(sql); await db.exec(sql); await db.exec(`do $t$ begin execute $f$${sql}$f$; end $t$`);
check("filen går att köra flera gånger och med execute", true);
const fp1 = await fingerprints(db);
const changed = Object.keys(fp1).filter((n) => fp0[n] && fp0[n] !== fp1[n]);
check("bara wallet_pass_ensure är omskriven", changed.join() === "wallet_pass_ensure" && Object.keys(PROD).every((n) => fp0[n] === fp1[n]), changed.join());
await db.exec("begin"); await db.exec("create or replace function public.wallet_pass_ensure(p_device text, p_slug text, p_platform text) returns jsonb language sql as $$ select '{}'::jsonb $$");
check("vakten stoppar okänt innehåll", /oväntat innehåll/.test(await err(sql.match(/do \$vakt\$[\s\S]*?end \$vakt\$;/)[0]) ?? "")); await db.exec("rollback");
await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers)
  values ('kafe', 'Kaféet', 'Café', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Kaffe', 'Kaffe', 4, 10, '[{"at":2,"text":"Kaka"}]'),
         ('test-bar', 'Baren', 'Bar', 'Lidingö', 'B', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]');
  insert into tags(cafe_id, token) select id, slug || '-abc12345' from cafes where slug in ('kafe','test-bar');
  update wallet_settings set value = '0' where name in ('web_stamps_per_day', 'google_wallet_live', 'apple_wallet_live');`);
const set = (n, v) => db.query("insert into wallet_settings(name, value) values ($1, $2) on conflict (name) do update set value = excluded.value", [n, v]);
const APP = "d_app_telefon_1", W = "w_" + "1".repeat(32);
const tap = (d, slug) => anon("select public.tap_token($1, $2)", [d, slug + "-abc12345"]);
const status = (d) => anon("select public.wallet_app_status($1)", [d]);
const ensure = (d, slug, p) => svc("select public.wallet_app_ensure($1, $2, $3)", [d, slug, p]);
const calls = async () => { const n = await val("select count(*)::int from net.calls"); await db.exec("delete from net.calls"); return n; };

check("ny telefon: inga kort", JSON.stringify((await status(APP)).cards) === "{}");
await tap(APP, "kafe"); await tap(APP, "test-bar");
let s = await status(APP);
check("Wallet av: inget erbjuds", s.ok && s.cards.kafe.google === null && s.cards.kafe.apple === null);
check("Wallet av: kortet skapas inte", (await ensure(APP, "kafe", "google")).error === "not_live");
await set("google_wallet_live", "1"); s = await status(APP);
check("Google på: kan läggas till, Apple inte", s.cards.kafe.google === "add" && s.cards["test-bar"].google === "add" && s.cards.kafe.apple === null);
await set("apple_wallet_live_test_bar", "1"); s = await status(APP);
check("ett ställe kan ha eget värde (bindestreck → _)", s.cards["test-bar"].apple === "add" && s.cards.kafe.apple === null);
await set("google_wallet_live_kafe", "0");
check("ett ställe kan stängas av", (await status(APP)).cards.kafe.google === null); await db.exec("delete from wallet_settings where name = 'google_wallet_live_kafe'");
await calls();
let e = await ensure(APP, "kafe", "google");
check("kortet skapas med appens stämplar", e.ok && e.created && e.card.stamps === 1 && e.app === true && /^[a-f0-9]{32}$/.test(e.serial));
check("samma kort igen", (await ensure(APP, "kafe", "google")).serial === e.serial && (await val("select count(*)::int from wallet_passes")) === 1);
check("appen får veta att kortet finns", (await status(APP)).cards.kafe.google === "added");
await db.exec("update stamps set stamped_at = stamped_at - interval '1 hour'"); await tap(APP, "kafe");
check("nästa stämpel i appen uppdaterar kortet", (await calls()) === 1);
const b = await svc("select public.wallet_pass_bind($1, $2)", [e.serial, e.auth_token]);
check("Öppna kortet: webbläsaren får aldrig appens id", b.ok && /^w_[a-f0-9]{32}$/.test(b.device));
check("webben visar samma stämplar", (await svc("select public.wallet_web_card($1, 'kafe')", [b.device])).card.stamps === 2);
const a = await ensure(APP, "test-bar", "apple");
check("Apple: tillagt först när en iPhone har kortet", a.ok && (await status(APP)).cards["test-bar"].apple === "add");
await svc("select public.wallet_apple_register($1, $2, $3, $4)", ["enhet1", a.serial, a.auth_token, "ab".repeat(32)]);
check("Apple: tillagt", (await status(APP)).cards["test-bar"].apple === "added");
// Nekas
check("kund utan kort", (await ensure("d_ingen_alls_1", "kafe", "google")).ok === false && (await val("select count(*)::int from users where device_id = 'd_ingen_alls_1'")) === 0);
check("okänt ställe", (await ensure(APP, "finns-inte", "google")).error === "not_found");
check("okänd plattform", (await ensure(APP, "kafe", "samsung")).error === "bad_platform");
check("webb-id nekas i appens väg", (await ensure(W, "kafe", "google")).error === "bad_device" && (await status(W)).error === "bad_device");
check("raderad kund nekas", (await ensure("raderad_x12345", "kafe", "google")).error === "bad_device" && (await status("raderad_x12345")).error === "bad_device");
check("tomt och kort id nekas", (await ensure(null, "kafe", "google")).ok === false && (await ensure("abc", "kafe", "google")).error === "bad_device" && (await status(null)).error === "bad_device");
check("trasigt webb-id nekas", (await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", ["w_trasigt123"])).error === "bad_device");
await svc("select public.wallet_web_tap($1, 'kafe-abc12345')", [W]);
check("webben som förut", (await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W])).created === true);
await db.exec("update cafes set active = false where slug = 'kafe'");
check("avstängt ställe erbjuds inte", !("kafe" in (await status(APP)).cards) && (await ensure(APP, "kafe", "google")).ok === false);
for (const role of ["anon", "authenticated"]) {
  const x = [];
  for (const q of [`select public.wallet_app_ensure('${APP}','kafe','google')`, `select public.wallet_pass_ensure('${APP}','kafe','google')`, "select public.wallet_live('google','kafe')", "select * from wallet_settings"]) { await db.exec(`set role ${role}`); x.push(await err(q)); await db.exec("reset role"); }
  check(`${role} når bara wallet_app_status`, x.every((m) => /permission denied/.test(m ?? "")) && (await as(role, "select public.wallet_app_status($1)", [APP])).ok === true);
}
console.log(`\n${ok} OK, ${fail} FEL`); process.exit(fail ? 1 : 0);
}
