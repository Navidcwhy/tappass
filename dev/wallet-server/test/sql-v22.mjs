// PGlite-test av v22 (Wallet och appen) ovanpå v20 + v21 och produktionens funktioner.
import { readFileSync } from "node:fs";
import { makeDb, fingerprints, PROD } from "./prod/build.mjs";
export async function setup22(file = "/home/claude/tappass/supabase_migration_v22_wallet_app.sql") {
  const { db } = await makeDb();
  await db.exec(readFileSync(new URL("../supabase/migration_v20_wallet_kort.sql", import.meta.url), "utf8"));
  await db.exec(readFileSync("/home/claude/tappass/supabase_migration_v21_apple_wallet.sql", "utf8"));
  await db.exec(readFileSync("/home/claude/wallet-spike/prod/v21/merge_users.sql", "utf8"));
  await db.exec(`alter table public.wheel_spins add user_id uuid references public.users(id) on delete cascade, add spin_date date, add won boolean, add claimed_cafe_id uuid;`);
  await db.exec(`create schema if not exists net;
    create table net.calls(id serial, url text, body jsonb);
    create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
      returns bigint language sql as $$ insert into net.calls(url, body) values (url, body) returning id::bigint $$;`);
  const sql = readFileSync(file, "utf8").replace(/^create extension if not exists pg_net.*$/m, "");
  return { db, sql };
}
if (process.argv[1].endsWith("sql-v22.mjs")) {
const { db, sql } = await setup22(process.argv[2]);
let ok = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? ok++ : fail++; console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`); };
const val = async (q, p = []) => Object.values((await db.query(q, p)).rows[0])[0];
const err = async (q, p = []) => { try { await db.query(q, p); return null; } catch (e) { return e.message; } };
const as = async (role, q, p = []) => { await db.exec(`set role ${role}`); try { return await val(q, p); } finally { await db.exec("reset role"); } };
const svc = (q, p) => as("service_role", q, p);
const anon = (q, p) => as("anon", q, p);

const fp0 = await fingerprints(db);
await db.exec(sql); await db.exec(sql);
check("filen går att köra två gånger", true);
const fp1 = await fingerprints(db);
check("appens och panelens funktioner är orörda", Object.keys(PROD).every((n) => fp0[n] === fp1[n]));
check("v21 är orörd", ["wallet_apple_pass", "wallet_apple_register", "wallet_apple_updated", "wallet_apple_tokens", "wallet_pass_synced"].every((n) => fp0[n] && fp0[n] === fp1[n]));
await db.exec(`do $t$ begin execute $f$${sql}$f$; end $t$`);
check("filen går att köra med execute", true);
// vakten
await db.exec("begin"); await db.exec("create or replace function public.wallet_web_card(p_device text, p_slug text) returns jsonb language sql as $$ select '{}'::jsonb $$");
check("vakten stoppar okänt innehåll", /oväntat innehåll/.test(await err(sql.match(/do \$vakt\$[\s\S]*?end \$vakt\$;/)[0]) ?? ""));
await db.exec("rollback");

await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers)
  values ('kafe', 'Kaféet', 'Café', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Kaffe', 'Kaffe', 4, 10, '[{"at":2,"text":"Kaka"}]'),
         ('bar', 'Baren', 'Bar', 'Lidingö', 'B', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]');
  insert into tags(cafe_id, token) select id, slug || '-abc12345' from cafes where slug in ('kafe','bar');
  update wallet_settings set value = '0' where name = 'web_stamps_per_day';`);
const W = "w_" + "1".repeat(32), W2 = "w_" + "2".repeat(32), APP = "d_app_telefon_1", APP2 = "d_app_telefon_2";
const back = () => db.exec("update stamps set stamped_at = stamped_at - interval '1 hour'");
const calls = async () => { const n = await val("select count(*)::int from net.calls"); await db.exec("delete from net.calls"); return n; };
const tapW = (d, slug = "kafe") => svc("select public.wallet_web_tap($1, $2)", [d, slug + "-abc12345"]);
const tapA = (d, slug = "kafe") => anon("select public.tap_token($1, $2)", [d, slug + "-abc12345"]);
const cardW = (d, slug = "kafe") => svc("select public.wallet_web_card($1, $2)", [d, slug]);
const stampsA = async (d) => Object.fromEntries((await anon("select public.load_wallet($1)", [d])).map((r) => [r.cafe.slug, r.stamps]));

// Webben som förut
let r = await tapW(W);
check("webben stämplar som förut", r.result.ok && r.card.stamps === 1 && r.app === false);
const gp = await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W]);
const ap = await svc("select public.wallet_pass_ensure($1, 'kafe', 'apple')", [W]);
check("Wallet-kort skapas, samma igen", gp.created && ap.created && (await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W])).serial === gp.serial);
await back(); r = await tapW(W);
check("stämpel på webben anropar inte /sync (webben gör det själv)", r.card.stamps === 2 && (await calls()) === 0);
await tapW(W, "bar"); await svc("select public.wallet_pass_ensure($1, 'bar', 'google')", [W]);

// Appens kund
await tapA(APP); check("appens kund utan Wallet: inget anrop", (await calls()) === 0);

// Flytten
check("okänt webb-id: inget kort", (await svc("select public.wallet_move_start($1)", [W2])).error === "no_card");
check("appens id nekas på webben", (await svc("select public.wallet_move_start($1)", [APP])).error === "bad_device");
const m0 = await svc("select public.wallet_move_start($1)", [W]);
let m = await svc("select public.wallet_move_start($1)", [W]);
check("koden: 32 hex och korten", /^[a-f0-9]{32}$/.test(m.code) && m.cards.length === 2 && m.cards.find((c) => c.slug === "kafe").stamps === 2, JSON.stringify(m.cards));
check("koden sparas bara som SHA-256", (await val("select count(*)::int from wallet_moves where code_hash = $1", [m.code])) === 0 && (await val("select count(*)::int from wallet_moves")) === 2);
const claim = (d, c, y = false) => anon("select public.wallet_move_claim($1, $2, $3)", [d, c, y]);
check("en äldre kod gäller tills flytten är gjord", (await claim(APP, m0.code)).ok === true);
for (let i = 0; i < 6; i++) await svc("select public.wallet_move_start($1)", [W]);
check("högst fem koder", (await val("select count(*)::int from wallet_moves")) === 5);
const old1 = (await svc("select public.wallet_move_start($1)", [W])).code;
m = await svc("select public.wallet_move_start($1)", [W]);
check("fel kod", (await claim(APP, "zz")).error === "bad_code" && (await claim(APP, "a".repeat(32))).error === "expired");
check("webb-id nekas i appen", (await claim(W2, m.code)).error === "bad_device" && (await claim("kort", m.code)).error === "bad_device");
let p = await claim(APP, m.code);
check("förhandsvisning flyttar inget", p.ok && p.cards.length === 2 && p.moved_stamps === undefined && (await stampsA(APP)).kafe === 1);
p = await claim(APP, m.code, true);
const s1 = await stampsA(APP);
check("flytten slår ihop korten", p.ok && p.moved_stamps === 3 && s1.kafe === 3 && s1.bar === 1, JSON.stringify([p.moved_stamps, s1]));
check("Wallet-korten säger till en gång per ställe", (await calls()) === 2);
check("koden går bara en gång, och de andra slutar gälla", (await claim(APP, old1, true)).error === "expired" && (await claim(APP, m.code, true)).error === "expired" && (await claim(APP2, m.code)).error === "expired");
check("webbens kundrad är borta, inga kunder för mycket", (await val("select count(*)::int from users")) === 1);

// Efteråt är det samma kund
r = await cardW(W);
check("webben visar appens kort", r.card.stamps === 3 && r.app === true && r.passes.length === 2);
check("ny flytt behövs inte", (await svc("select public.wallet_move_start($1)", [W])).error === "already");
await back(); r = await tapW(W);
check("stämpel på webben hamnar i appen", r.card.stamps === 4 && (await stampsA(APP)).kafe === 4 && (await calls()) === 0);
await back();
r = await svc("select public.wallet_web_redeem($1, 'kafe', 'kafe-abc12345', 2)", [W]);
check("inlösen på webben gäller appens kort", r.result.ok && r.card.stamps === 2 && (await stampsA(APP)).kafe === 2, JSON.stringify(r.result));
r = await svc("select public.wallet_web_save($1, 'kafe', 2)", [W]);
check("spara på webben", r.result.ok && r.card.pending && !!r.code);
r = await svc("select public.wallet_web_cancel($1, 'kafe')", [W]);
check("ångra på webben", r.result.ok && !r.card.pending); await calls();
await back(); await tapA(APP);
check("stämpel i appen säger till Wallet", (await calls()) === 1 && (await cardW(W)).card.stamps === 3);
const sv = await anon("select public.save_reward($1, 'kafe', 2)", [APP]);
check("sparad belöning i appen säger till Wallet", sv.ok && (await calls()) === 1);
const body = async () => (await db.query("select url, body from net.calls order by id desc limit 1")).rows[0];
await db.exec("update redemptions set status = 'redeemed', redeemed_at = now() where status = 'saved'");
const b = await body();
check("inlöst kod i panelen säger till Wallet", b.url === "https://yaizagzyjfxvbqpknlsj.supabase.co/functions/v1/wallet/sync" && b.body.serial === gp.serial && b.body.k === gp.auth_token);
await calls();

// Länken på kortet
const bind = (s, k) => svc("select public.wallet_pass_bind($1, $2)", [s, k]);
let bd = await bind(gp.serial, gp.auth_token);
check("länken ger webb-id:t, aldrig appens id", bd.ok && bd.device === W && bd.slug === "kafe");
await db.exec("delete from wallet_web_ids"); bd = await bind(ap.serial, ap.auth_token);
check("saknas webb-id skapas ett", /^w_[a-f0-9]{32}$/.test(bd.device) && (await cardW(bd.device)).card.stamps === (await stampsA(APP)).kafe);
check("samma webb-id nästa gång", (await bind(gp.serial, gp.auth_token)).device === bd.device);
check("fel nyckel", (await bind(gp.serial, "0".repeat(64))).ok === false);

// En andra webbläsare med eget Wallet-kort för samma ställe
await tapW(W2); const g2 = await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W2]);
const before = (await stampsA(APP)).kafe;
const m2 = await svc("select public.wallet_move_start($1)", [W2]);
p = await claim(APP, m2.code, true);
r = await cardW(W2);
check("andra webbläsaren: båda Wallet-korten följer med", p.ok && (await stampsA(APP)).kafe === before + 1 && r.passes.filter((x) => x.platform === "google").length === 2 && r.passes.some((x) => x.serial === g2.serial));
check("knappen ger det äldsta kortet", (await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W2])).serial === gp.serial);

// Appen utan tidigare kund, sparad belöning på webben följer med
const W3 = "w_" + "3".repeat(32); await tapW(W3); await back(); await tapW(W3);
await svc("select public.wallet_web_save($1, 'kafe', 2)", [W3]);
const m3 = await svc("select public.wallet_move_start($1)", [W3]);
check("sparad belöning syns före flytten", m3.cards[0].pending === true);
p = await claim(APP2, m3.code, true);
const lw = (await anon("select public.load_wallet($1)", [APP2]))[0];
check("ny telefon: kort och sparad belöning följer med", p.ok && lw.stamps === 2 && lw.pending === true && lw.pending_tier === 2);
// Utgången kod
const W4 = "w_" + "4".repeat(32); await tapW(W4); const m4 = await svc("select public.wallet_move_start($1)", [W4]);
await db.exec("update wallet_moves set expires_at = now() - interval '1 second'");
check("utgången kod", (await claim(APP, m4.code, true)).error === "expired");

// Raderat konto: länken och webbläsaren tappar kortet
await db.exec(`update users set device_id = 'raderad_x' where device_id = '${APP2}'`);
check("raderad kund: webben ser inget kort", (await cardW(W3)).card === null);

// Fel i anropet stoppar aldrig stämplingen
await db.exec("alter function net.http_post(text, jsonb, jsonb, jsonb, int) rename to borta"); await back();
r = await tapA(APP); check("fel i anropet stoppar inte stämplingen", r.ok === true, JSON.stringify(r).slice(0, 80));
await db.exec("alter function net.borta(text, jsonb, jsonb, jsonb, int) rename to http_post; update wallet_settings set value = '' where name = 'wallet_sync_url'"); await calls(); await back();
await tapA(APP); check("tom adress stänger av anropen", (await calls()) === 0);

// Behörigheter
for (const role of ["anon", "authenticated"]) {
  const e = [];
  for (const q of ["select public.wallet_move_start('" + W + "')", "select public.wallet_move_cards('" + APP + "')", "select public.wallet_device('" + W + "')", "select public.wallet_sync_user(null, null)",
    "select public.merge_users(null, null)", "select public.wallet_web_card('" + W + "', 'kafe')", "select public.wallet_pass_bind('a','b')", "select * from public.wallet_web_ids", "select * from public.wallet_moves"]) {
    await db.exec(`set role ${role}`); e.push(await err(q)); await db.exec("reset role");
  }
  check(`${role} når bara wallet_move_claim`, e.every((x) => /permission denied/.test(x ?? "")), e.filter((x) => !/permission denied/.test(x ?? "")).join("|"));
}
console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
}
