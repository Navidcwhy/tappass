// PGlite-test av v25 (webbläsaren och Wallet-kortet hittar varandra igen) ovanpå v24
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setup24 } from "./setup24.mjs";
import { fingerprints, PROD } from "./prod/build.mjs";
const FILE = "/home/claude/tappass/supabase_migration_v25_hitta_kortet.sql";
const sql = readFileSync(FILE, "utf8");
const { db } = await setup24();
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
check("inget annat är omskrivet", Object.keys(fp0).every((n) => fp0[n] === fp1[n]) && Object.keys(PROD).every((n) => fp0[n]));
check("en ny funktion", Object.keys(fp1).filter((n) => !fp0[n]).join() === "wallet_web_link", "wallet_web_link " + fp1.wallet_web_link + ", fil md5 " + createHash("md5").update(sql).digest("hex"));
const vakt = sql.match(/do \$vakt\$[\s\S]*?end \$vakt\$;/)[0];
await db.exec("begin"); await db.exec("alter function public.wallet_move_cards(text) rename to borta");
check("vakten kräver v22", /v25: wallet_move_cards saknas/.test(await err(vakt) ?? "")); await db.exec("rollback");
for (const role of ["anon", "authenticated"]) {
  await db.exec(`set role ${role}`); const e = await err("select public.wallet_web_link(null, 'a', 'b')"); await db.exec("reset role");
  check(role + " når inte funktionen", /permission denied/.test(e ?? ""));
}

await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers)
  values ('kafe', 'Kaféet', 'Café', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Kaffe', 'Kaffe', 9, 10, '[{"at":2,"text":"Kaka"}]'),
         ('bar', 'Baren', 'Bar', 'Lidingö', 'B', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]');
  insert into tags(cafe_id, token) select id, slug || '-abc12345' from cafes where slug in ('kafe','bar');
  update wallet_settings set value = '0' where name = 'web_stamps_per_day';`);
const w = (n) => "w_" + String(n).padStart(2, "0").repeat(16);
const tapW = (d, slug = "kafe") => svc("select public.wallet_web_tap($1, $2)", [d, slug + "-abc12345"]);
const tapA = (d, slug = "kafe") => anon("select public.tap_token($1, $2)", [d, slug + "-abc12345"]);
// Senaste stämpeln flyttas till kl. 12 (+ min minuter) för d dagar sedan, svensk tid
const at = (dev, days, slug = "kafe", min = 0) => db.query(`update stamps set stamped_at = public.sthlm_midnight(public.sthlm_today() - $3::int) + interval '12 hours' + make_interval(mins => $4)
  where id in (select s.id from stamps s join users u on u.id = s.user_id join cafes c on c.id = s.cafe_id where u.device_id = $1 and c.slug = $2 and s.stamped_at > now() - interval '5 seconds')`, [dev, slug, days, min]);
const give = async (dev, days, slug = "kafe") => { for (const d of days) { const r = await (dev.startsWith("w_") ? tapW(dev, slug) : tapA(dev, slug)); if (!(r.result ?? r).ok) throw new Error(JSON.stringify(r.result ?? r)); await at(dev, d, slug); } };
const pass = (dev, slug = "kafe", kind = "google") => svc("select public.wallet_pass_ensure($1, $2, $3)", [dev, slug, kind]);
const link = (dev, p, merge = null) => svc("select public.wallet_web_link($1, $2, $3, $4)", [dev, p.serial, p.auth_token, merge]);
const card = async (dev, slug = "kafe") => (await svc("select public.wallet_web_card($1, $2)", [dev, slug])).card;
const rows = (dev) => val("select count(*)::int from stamps s join users u on u.id = s.user_id where u.device_id = $1", [dev]);
const total = () => val("select count(*)::int from stamps");
const calls = async () => { const n = await val("select count(*)::int from net.calls"); await db.exec("delete from net.calls"); return n; };

// ── Som förut ───────────────────────────────────────────────────────────
await give(w(1), [5, 4, 3]); const p1 = await pass(w(1));
let r = await link(w(2), { ...p1, auth_token: "0".repeat(64) });
check("fel nyckel nekas", r.ok === false && r.error === "not_found" && !("device" in r));
r = await link(null, p1); check("utan kaka: kopplas till kortet", r.ok && r.device === w(1) && r.slug === "kafe" && r.platform === "google");
r = await link("d_app_nagot_1", p1); check("appens id i kakan räknas inte", r.ok && r.device === w(1));
r = await link(w(1), p1); check("samma webbläsare: inget händer", r.ok && r.device === w(1) && !r.merged);
r = await link(w(2), p1); check("ny webbläsare utan stämplar: kopplas", r.ok && r.device === w(1) && (await card(w(1))).stamps === 3);
const old = await svc("select public.wallet_pass_bind($1, $2)", [p1.serial, p1.auth_token]);
check("samma svar som v22 när inget krockar", JSON.stringify(old) === JSON.stringify(await link(null, p1)));

// ── Rensad kaka: webbläsaren har börjat om ────────────────────────────────
await give(w(3), [2]); await give(w(3), [1], "bar"); const p3 = await pass(w(3)); await calls();
let n0 = await total();
r = await link(w(3), p1);
check("kunden får frågan, med webbläsarens kort", r.ok === false && r.error === "other_card" && r.slug === "kafe" && r.cards.length === 2 &&
  r.cards.map((c) => `${c.slug}${c.stamps}/${c.needed}`).sort().join() === "bar1/5,kafe1/9" && !("device" in r), JSON.stringify(r.cards));
check("…och inget har ändrats", (await total()) === n0 && (await card(w(3))).stamps === 1 && (await card(w(1))).stamps === 3 && (await calls()) === 0);
r = await link(w(3), p1, false);
check("nej: webbläsaren visar Wallet-kortet, stämplarna ligger kvar för sig", r.ok && r.device === w(1) && !r.merged && (await card(w(3))).stamps === 1);
r = await link(w(3), p1, true);
check("ja: korten slås ihop", r.ok && r.merged === true && r.device === w(3) && (await card(w(1))).stamps === 4 && (await card(w(3))).stamps === 4 && (await card(w(3), "bar")).stamps === 1);
check("inga stämplar försvann", (await total()) === n0);
check("båda Wallet-korten hör till samma kund", (await val("select count(distinct user_id)::int from wallet_passes where serial in ($1, $2)", [p1.serial, p3.serial])) === 1);
check("Wallet-korten uppdateras", (await calls()) === 1);
r = await link(w(3), p1, true); check("igen: redan samma kund, webbläsarens id behålls", r.ok && r.device === w(3) && !r.merged && (await total()) === n0);
await give(w(3), [0]); check("nästa stämpel hamnar på det gemensamma kortet", (await card(w(1))).stamps === 5);

// ── Samma dag räknas en gång ─────────────────────────────────────────────
await give(w(4), [6, 2]); const p4 = await pass(w(4));
await give(w(5), [2, 1]); n0 = await total();
r = await link(w(5), p4, true);
check("samma dag räknas en gång, andra dagar följer med", r.merged && (await card(w(4))).stamps === 3 && (await total()) === n0 - 1);
await give(w(6), [0]); const p6 = await pass(w(6));
for (let i = 11; i <= 15; i++) { await give(w(i), [0]); await link(w(i), p6, true); }
check("fem webbläsare samma dag ger fortfarande en stämpel", (await card(w(6))).stamps === 1);
await give(w(7), [0], "bar"); r = await link(w(7), p6, true);
check("samma dag hos ett annat ställe följer med", r.merged && (await card(w(6), "bar")).stamps === 1 && (await card(w(6))).stamps === 1);
// Lugn timme: tappet och extrastämpeln hör ihop
await give(w(8), [3]); const p8 = await pass(w(8)); await give(w(9), [3]);
await db.query("insert into stamps(user_id, cafe_id, source, stamped_at) select u.id, c.id, 'quiet', public.sthlm_midnight(public.sthlm_today() - 3) + interval '12 hours' from users u, cafes c where u.device_id = $1 and c.slug = 'kafe'", [w(9)]);
check("lugn timme: två stämplar i webbläsaren", (await card(w(9))).stamps === 2);
await link(w(9), p8, true); check("…räknas inte heller två gånger", (await card(w(8))).stamps === 1);

// ── Inlöst och sparat ────────────────────────────────────────────────────
await give(w(20), [9]); const p20 = await pass(w(20));
await give(w(21), [9, 8]);
r = await svc("select public.wallet_web_redeem($1, 'kafe', 'kafe-abc12345', 2)", [w(21)]);
await db.query("update redemptions set redeemed_at = public.sthlm_midnight(public.sthlm_today() - 7), saved_at = public.sthlm_midnight(public.sthlm_today() - 7) where user_id = (select id from users where device_id = $1)", [w(21)]);
await give(w(21), [4]); const before = await rows(w(21));
check("webbläsaren har löst in och börjat om", r.result.ok && (await card(w(21))).stamps === 1 && before === 3);
n0 = await total(); await link(w(21), p20, true);
check("stämplar som redan lösts in rörs inte", (await total()) === n0 && (await card(w(20))).stamps === 2, `${(await card(w(20))).stamps} stämplar`);
await give(w(22), [9]); const p22 = await pass(w(22)); await give(w(23), [3, 2]);
await svc("select public.wallet_web_save($1, 'kafe', 2)", [w(23)]);
r = await link(w(23), p22); check("sparad belöning syns i frågan", r.error === "other_card" && r.cards[0].pending === true);
await link(w(23), p22, true); const c22 = await card(w(22));
check("sparad belöning blir klar igen på det gemensamma kortet", c22.stamps === 3 && c22.pending === false);

// ── Kunden samlar i appen ────────────────────────────────────────────────
const APP = "d_app_telefon_1", APP2 = "d_app_telefon_2";
const passA = async (dev, slug = "kafe") => { await db.exec("insert into wallet_settings(name, value) values ('google_wallet_live', '1') on conflict (name) do update set value = '1'"); return svc("select public.wallet_app_ensure($1, $2, 'google')", [dev, slug]); };
const app = async (dev) => Object.fromEntries((await anon("select public.load_wallet($1)", [dev])).map((x) => [x.cafe.slug, x.stamps]));
await give(APP, [7, 6]); const pa = await passA(APP);
await give(w(30), [1]); r = await link(w(30), pa);
check("avinstallerad app: webbläsaren har börjat om, kunden får frågan", r.error === "other_card" && !JSON.stringify(r).includes(APP));
r = await link(w(30), pa, true);
check("…och slås ihop med appens kund", r.merged && r.device === w(30) && (await app(APP)).kafe === 3 && (await card(w(30))).stamps === 3 && !JSON.stringify(r).includes(APP));
check("kunden i appen är kvar", (await val("select count(*)::int from users where device_id = $1", [APP])) === 1 && (await val("select count(*)::int from users where device_id = $1", [w(30)])) === 0);
await give(w(31), [5]); const p31 = await pass(w(31));
r = await link(w(30), p31, true);
check("webbläsaren hör till appen, kortet till en webbkund: appens kund blir kvar", r.merged && r.device === w(30) && (await app(APP)).kafe === 4 && (await val("select u.device_id from wallet_passes p join users u on u.id = p.user_id where p.serial = $1", [p31.serial])) === APP);
await give(APP2, [3]); const pa2 = await passA(APP2); n0 = await total();
r = await link(w(30), pa2); check("två kunder i appen: ingen fråga", r.ok && /^w_/.test(r.device) && r.device !== w(30));
r = await link(w(30), pa2, true); check("…och slås aldrig ihop", r.ok && !r.merged && (await app(APP)).kafe === 4 && (await app(APP2)).kafe === 1 && (await total()) === n0);
await db.query("update users set device_id = 'raderad_' || device_id where device_id = $1", [APP2]);
check("raderad kund: länken gäller inte", (await link(w(30), pa2)).ok === false);
console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
