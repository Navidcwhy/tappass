// PGlite-test av v20 mot produktionens funktioner (test/prod/build.mjs).
import { readFileSync } from "node:fs";
import { makeDb, fingerprints, PROD } from "./prod/build.mjs";

const { db } = await makeDb();
let ok = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? ok++ : fail++; console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`); };
const one = async (sql, params = []) => (await db.query(sql, params)).rows[0];
const val = async (sql, params = []) => Object.values((await db.query(sql, params)).rows[0])[0];
const err = async (sql, params = []) => { try { await db.query(sql, params); return null; } catch (e) { return e.message; } };
const V20 = readFileSync(new URL("../supabase/migration_v20_wallet_kort.sql", import.meta.url), "utf8");

const before = await fingerprints(db);
await db.exec(V20);
await db.exec(V20);
check("filen går att köra två gånger", true);
const after = await fingerprints(db);
check("befintliga funktioner är orörda", Object.keys(PROD).every((n) => before[n] === after[n]));

// Testdata: ett vanligt ställe med en mindre belöning, en kedja med ett ställe, ett ställe med
// en dynamisk tagg (AN12196:s nycklar och läsning) och ett inaktivt ställe.
await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short,
                    stamps_needed, stamp_cooldown_seconds, reward_tiers)
  values ('testkafe', 'Testkaféet', 'Café', 'Lidingö', 'T', '#8E3B24', '#eee', '#333', 'Gratis kaffe', 'Kaffe', 3, 10,
          '[{"at": 2, "text": "Kaka"}]'),
         ('andra', 'Andra stället', 'Café', 'Lidingö', 'A', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]'),
         ('stangt', 'Stängt', 'Café', 'Lidingö', 'S', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]'),
         ('dyn', 'Dynamiskt', 'Café', 'Lidingö', 'D', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]');
  update cafes set active = false where slug = 'stangt';
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short,
                    stamps_needed, stamp_cooldown_seconds, is_chain)
  values ('kedjan', 'Kedjan', 'Café', 'Stockholm', 'K', '#116644', '#eee', '#333', 'Kaffe', 'Kaffe', 4, 10, true);
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short,
                    stamps_needed, stamp_cooldown_seconds, chain_id)
  values ('kedjan-a', 'Kedjan Söder', 'Café', 'Söder', 'K', '#116644', '#eee', '#333', 'Kaffe', 'Kaffe', 4, 10,
          (select id from cafes where slug = 'kedjan'));
  insert into tags(cafe_id, token) select id, 'testkafe-abc12345' from cafes where slug = 'testkafe';
  insert into tags(cafe_id, token) select id, 'andra-qwe98765' from cafes where slug = 'andra';
  insert into tags(cafe_id, token) select id, 'stangt-01' from cafes where slug = 'stangt';
  insert into tags(cafe_id, token) select id, 'kedjan-a-zz11' from cafes where slug = 'kedjan-a';
  insert into tags(cafe_id, token) select id, 'dyn-01' from cafes where slug = 'dyn';
  insert into tag_sdm(tag_id, meta_key, file_key, master_key)
    select id, '\\x00000000000000000000000000000000', '\\x00000000000000000000000000000000', '\\x00000000000000000000000000000000'
      from tags where token = 'dyn-01';
`);

const W = (n) => "w_" + String(n).padStart(32, "0");
const svc = async (fn, args) => {
  await db.exec("set role service_role");
  try { return (await db.query(`select public.${fn}(${args.map((_, i) => "$" + (i + 1)).join(", ")}) as r`, args)).rows[0].r; }
  finally { await db.exec("reset role"); }
};
const startOfToday = "public.sthlm_midnight(public.sthlm_today()) + interval '1 second'";
const yesterday = "public.sthlm_midnight(public.sthlm_today() - 1) + interval '12 hours'";
const moveStamps = (dev, to) => db.exec(`update stamps set stamped_at = ${to} where user_id = (select id from users where device_id = '${dev}')`);

// --- Webb-id:t kontrolleras ---------------------------------------------------------------------
for (const bad of ["d_abcdef1234567890", "w_123", "W_" + "0".repeat(32), "w_" + "g".repeat(32), "", null]) {
  const r = await svc("wallet_web_tap", [bad, "testkafe-abc12345"]);
  check(`fel webb-id nekas (${bad})`, r.result.error === "bad_device");
}
check("fel webb-id i card", (await svc("wallet_web_card", ["d_x1234567", "testkafe"])).error === "bad_device");
check("fel webb-id i redeem", (await svc("wallet_web_redeem", ["x", "testkafe", "testkafe-abc12345", null])).result.error === "bad_device");
check("fel webb-id i ensure", (await svc("wallet_pass_ensure", ["x", "testkafe", "google"])).error === "bad_device");
check("ingen kundrad skapades av fel id", (await val("select count(*)::int from users")) === 0);

// --- Första stämpeln --------------------------------------------------------------------------
const A = W(1);
let r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("första stämpeln", r.result.ok === true && r.result.stamps === 1 && r.result.complete === false, JSON.stringify(r.result).slice(0, 120));
check("kortet följer med (load_wallet-raden)", r.card && r.card.cafe.slug === "testkafe" && r.card.stamps === 1 && r.card.pending === false);
check("inga Wallet-kort än, ingen kod", Array.isArray(r.passes) && r.passes.length === 0 && r.code === null);
check("kundraden skapades med webb-id:t", (await val("select count(*)::int from users where device_id = $1", [A])) === 1);
const tapRow = await one("select source, place_id = cafe_id as same from stamps");
check("stämpeln är en riktig stämpling på stället", tapRow.source === "tap" && tapRow.same === true);

// Hela adressen fungerar som i appen
r = await svc("wallet_web_tap", [W(2), "https://tappass.se/t/TESTKAFE-abc12345"]);
check("hela adressen med versaler ger stämpel", r.result.ok === true && r.card.stamps === 1);

// --- Dygnsgränsen -------------------------------------------------------------------------------
await moveStamps(A, startOfToday);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("andra stämplingen samma dygn nekas", r.result.ok === false && r.result.error === "web_daily" && r.result.stamps === 1);
check("…med kortet och butiken", r.card.stamps === 1 && r.result.cafe.slug === "testkafe");
check("ingen ny stämpel", (await val("select count(*)::int from stamps s join users u on u.id = s.user_id where u.device_id = $1", [A])) === 1);
r = await svc("wallet_web_tap", [A, "https://tappass.se/t/testkafe-abc12345?e=" + "a".repeat(32) + "&c=" + "b".repeat(16)]);
check("påhittad e/c på en statisk tagg kringgår inte gränsen", r.result.error === "web_daily");
// Ett annat ställe samma dygn går bra
r = await svc("wallet_web_tap", [A, "andra-qwe98765"]);
check("annat ställe samma dygn ger stämpel", r.result.ok === true && r.card.cafe.slug === "andra");
// Gränsen 0 = av (butikens väntetid gäller fortfarande)
await db.exec("update wallet_settings set value = '0' where name = 'web_stamps_per_day'");
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("med gränsen 0 ges stämpeln", r.result.ok === true && r.result.stamps === 2);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("butikens väntetid gäller ändå", r.result.error === "cooldown");
await db.exec("update wallet_settings set value = 'fel' where name = 'web_stamps_per_day'");
await moveStamps(A, startOfToday);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("ett trasigt värde betyder 1 per dygn", r.result.error === "web_daily");
await db.exec("delete from wallet_settings where name = 'web_stamps_per_day'");
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("saknat värde betyder 1 per dygn", r.result.error === "web_daily");
await db.exec("insert into wallet_settings(name, value) values ('web_stamps_per_day', '1')");
// Eget värde för ett kort går före det gemensamma
await db.exec("insert into wallet_settings(name, value) values ('web_stamps_per_day_testkafe', '0')");
await moveStamps(A, startOfToday);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("kortets eget värde (0) går före", r.result.ok === true && r.result.stamps === 3, JSON.stringify(r.result).slice(0, 80));
await db.exec("delete from stamps where id = (select id from stamps where user_id = (select id from users where device_id = '" + A + "') order by stamped_at desc limit 1)");
await db.exec("update wallet_settings set value = 'x' where name = 'web_stamps_per_day_testkafe'");
await moveStamps(A, startOfToday);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("trasigt eget värde → det gemensamma (1)", r.result.error === "web_daily");
await db.exec("update wallet_settings set value = '0' where name = 'web_stamps_per_day_andra'");
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("ett annat korts värde påverkar inte", r.result.error === "web_daily");
await db.exec("delete from wallet_settings where name in ('web_stamps_per_day_testkafe', 'web_stamps_per_day_andra')");
// Nästa dygn
await moveStamps(A, yesterday);
r = await svc("wallet_web_tap", [A, "testkafe-abc12345"]);
check("nästa dygn ges stämpeln – kortet fullt", r.result.ok === true && r.result.stamps === 3 && r.result.complete === true);

// Lugna timmar/bonus räknas inte som stämplingar i gränsen
const B = W(3);
await db.exec("update cafes set quiet_hours = '[{\"days\":[1,2,3,4,5,6,7],\"from\":\"00:00\",\"to\":\"24:00\"}]' where slug = 'andra'");
r = await svc("wallet_web_tap", [B, "andra-qwe98765"]);
check("lugn timme ger 2 stämplar på webben", r.result.ok === true && r.result.stamps === 2 && r.result.quiet_applied === true);
await moveStamps(B, startOfToday);
r = await svc("wallet_web_tap", [B, "andra-qwe98765"]);
check("…men räknas som en stämpling i gränsen", r.result.error === "web_daily");
await db.exec("update cafes set quiet_hours = '[]' where slug = 'andra'");

// --- Okänd tagg och stängt ställe --------------------------------------------------------------
r = await svc("wallet_web_tap", [W(4), "finns-inte-01"]);
check("okänd tagg", r.result.error === "unknown_tag" && r.card === null && r.card_id === null);
r = await svc("wallet_web_tap", [W(4), "stangt-01"]);
check("stängt ställe", r.result.error === "inactive_cafe");

// --- Inlösen ----------------------------------------------------------------------------------
// A har ett fullt kort (3 av 3) med en mindre belöning vid 2.
r = await svc("wallet_web_redeem", [A, "testkafe", "andra-qwe98765", null]);
check("fel butiks stämpel", r.result.error === "wrong_tag" && r.result.expected === "Testkaféet" && r.result.got === "Andra stället");
r = await svc("wallet_web_redeem", [A, "testkafe", "andra-qwe98765", 2]);
check("fel stämpel med vald belöning", r.result.error === "wrong_tag");
check("…och valet sparas inte", (await val("select count(*)::int from redemptions where status = 'saved'")) === 0);
r = await svc("wallet_web_redeem", [A, "testkafe", "testkafe-abc12345", 1]);
check("okänd belöningsnivå", r.result.error === "unknown_tier" && (await val("select count(*)::int from redemptions")) === 0);
r = await svc("wallet_web_redeem", [A, "testkafe", "testkafe-abc12345", 2]);
check("lös in den mindre belöningen", r.result.ok === true && r.result.reward === "Kaka" && r.result.carry_over === 1, JSON.stringify(r.result));
check("kortet börjar om på överskottet", r.card.stamps === 1 && r.card.pending === false && r.code === null);
let red = await one("select status, tier_at, redeemed_via, carry_over, reward_name from redemptions");
check("raden: inlöst med stämpeln, nivå 2", red.status === "redeemed" && red.tier_at === 2 && red.redeemed_via === "tap" && red.carry_over === 1 && red.reward_name === "Kaka");

// Spara (koden som reserv) → tapp ger pending_reward → lös in med stämpeln
const C = W(5);
for (let i = 0; i < 3; i++) { await svc("wallet_web_tap", [C, "testkafe-abc12345"]); await moveStamps(C, `${yesterday} - interval '${i + 1} days'`); }
r = await svc("wallet_web_card", [C, "testkafe"]);
check("kortet: 3 av 3", r.ok === true && r.card.stamps === 3);
r = await svc("wallet_web_redeem", [C, "testkafe", "testkafe-abc12345", 5]);
check("en nivå över antalet stämplar sparar hela kortet (som save_reward)", r.result.ok === true && r.result.reward === "Kaffe", JSON.stringify(r.result));
// ny kund C2 för spara-flödet
const D = W(6);
for (let i = 0; i < 3; i++) { await svc("wallet_web_tap", [D, "testkafe-abc12345"]); await moveStamps(D, `${yesterday} - interval '${i + 1} days'`); }
r = await svc("wallet_web_save", [D, "testkafe", null]);
check("spara belöningen ger en kod", r.result.ok === true && /^[1-9][0-9]{5}$/.test(r.result.code) && r.code === r.result.code && r.card.pending === true);
const code = r.code;
r = await svc("wallet_web_tap", [D, "testkafe-abc12345"]);
check("tapp med sparad belöning: pending_reward", r.result.error === "pending_reward" && r.code === code);
await moveStamps(D, startOfToday);
r = await svc("wallet_web_tap", [D, "testkafe-abc12345"]);
check("…även när dygnsgränsen är nådd", r.result.error === "pending_reward");
r = await svc("wallet_web_save", [D, "testkafe", 2]);
check("byta till den mindre belöningen behåller koden", r.result.ok === true && r.result.code === code && r.result.reward === "Kaka");
r = await svc("wallet_web_cancel", [D, "testkafe"]);
check("ångra – samla vidare", r.result.ok === true && r.result.stamps === 3 && r.code === null && r.card.pending === false);
r = await svc("wallet_web_cancel", [D, "testkafe"]);
check("ångra utan sparad belöning", r.result.error === "nothing_saved");
r = await svc("wallet_web_save", [D, "testkafe", null]);
r = await svc("wallet_web_redeem", [D, "testkafe", "https://tappass.se/t/testkafe-abc12345?e=" + "a".repeat(32) + "&c=" + "b".repeat(16), null]);
check("lös in den sparade med stämpeln (adress och e/c skalas bort)", r.result.ok === true && r.result.reward === "Kaffe" && r.result.carry_over === 0, JSON.stringify(r.result));
check("koden är borta efteråt", r.code === null && r.card.stamps === 0);
r = await svc("wallet_web_redeem", [D, "testkafe", "testkafe-abc12345", null]);
check("igen direkt: 'already' (som appen)", r.result.ok === true && r.result.already === true);

// Fullt kort utan sparad kod och utan vald nivå → huvudbelöningen direkt
const E = W(7);
for (let i = 0; i < 2; i++) { await svc("wallet_web_tap", [E, "testkafe-abc12345"]); await moveStamps(E, `${yesterday} - interval '${i + 1} days'`); }
r = await svc("wallet_web_redeem", [E, "testkafe", "testkafe-abc12345", null]);
check("bara en mindre belöning nådd och ingen vald: choose_reward", r.result.error === "choose_reward" && r.result.stamps === 2);
r = await svc("wallet_web_redeem", [E, "andra", "andra-qwe98765", null]);
check("inget kort hos stället: not_complete", r.result.error === "not_found" || r.result.error === "not_complete", r.result.error);
r = await svc("wallet_web_redeem", [E, "finns-inte", "testkafe-abc12345", null]);
check("okänt ställe", r.result.error === "not_found");

// --- Kedjan -------------------------------------------------------------------------------------
const K = W(8);
r = await svc("wallet_web_tap", [K, "kedjan-a-zz11"]);
check("stämpel hos kedjans ställe räknas på kedjans kort", r.result.ok === true && r.card.cafe.slug === "kedjan" && r.result.place.slug === "kedjan-a");
r = await svc("wallet_web_card", [K, "kedjan-a"]);
check("ställets slug ger kedjans kort", r.ok === true && r.card.cafe.slug === "kedjan");
for (let i = 0; i < 3; i++) { await moveStamps(K, `${yesterday} - interval '${i + 1} days'`); await svc("wallet_web_tap", [K, "kedjan-a-zz11"]); }
r = await svc("wallet_web_redeem", [K, "kedjan", "kedjan-a-zz11", null]);
check("lös in kedjans kort med ställets stämpel", r.result.ok === true && r.card.stamps === 0);
check("platsen sparas", (await val("select c.slug from redemptions r join cafes c on c.id = r.place_id where r.user_id = (select id from users where device_id = $1)", [K])) === "kedjan-a");

// --- Dynamisk tagg ------------------------------------------------------------------------------
const Y = W(9);
const SUN = "?e=EF963FF7828658A599F3041510671E88&c=94EED9EE65337086";   // NXP AN12196
r = await svc("wallet_web_tap", [Y, "dyn-01"]);
check("statisk läsning av en tagg med nycklar (inte tvingad)", r.result.ok === true);
await moveStamps(Y, startOfToday);
r = await svc("wallet_web_tap", [Y, "dyn-01"]);
check("…andra statiska samma dygn nekas", r.result.error === "web_daily");
r = await svc("wallet_web_tap", [Y, "https://tappass.se/t/dyn-01" + SUN]);
check("en äkta dynamisk läsning räknas inte i gränsen", r.result.ok === true && r.card.stamps === 2, JSON.stringify(r.result).slice(0, 100));
await moveStamps(Y, startOfToday);
r = await svc("wallet_web_tap", [Y, "https://tappass.se/t/dyn-01" + SUN]);
check("samma läsning igen: replay", r.result.error === "replay");
r = await svc("wallet_web_tap", [Y, "dyn-01?e=" + "a".repeat(32) + "&c=" + "b".repeat(16)]);
check("fel e/c: sdm_invalid", r.result.error === "sdm_invalid");

// --- Wallet-kort --------------------------------------------------------------------------------
const N = W(10);
check("Wallet-kort utan kund", (await svc("wallet_pass_ensure", [N, "testkafe", "google"])).error === "not_found");
await svc("wallet_web_tap", [N, "andra-qwe98765"]);
check("Wallet-kort utan kort hos stället", (await svc("wallet_pass_ensure", [N, "testkafe", "google"])).error === "no_card");
check("fel plattform", (await svc("wallet_pass_ensure", [N, "andra", "samsung"])).error === "bad_platform");
r = await svc("wallet_pass_ensure", [N, "andra", "google"]);
check("Wallet-kortet skapas", r.ok === true && r.created === true && /^[a-f0-9]{32}$/.test(r.serial) && /^[a-f0-9]{64}$/.test(r.auth_token));
check("…och syns i kortet", r.passes.length === 1 && r.passes[0].platform === "google" && r.passes[0].serial === r.serial && r.passes[0].auth_token === r.auth_token);
const serial = r.serial, auth = r.auth_token;
r = await svc("wallet_pass_ensure", [N, "andra", "google"]);
check("andra gången: samma kort", r.ok === true && r.created === false && r.serial === serial && r.auth_token === auth);
r = await svc("wallet_pass_ensure", [N, "andra", "apple"]);
check("Apple-kort är ett eget", r.ok === true && r.created === true && r.serial !== serial && r.passes.length === 2);
r = await svc("wallet_pass_bind", [serial, auth]);
check("länken på kortet ger webb-id och kort", r.ok === true && r.device === N && r.slug === "andra" && r.platform === "google");
r = await svc("wallet_pass_bind", [serial.toUpperCase(), auth.toUpperCase()]);
check("…versaler spelar ingen roll", r.ok === true);
check("fel nyckel", (await svc("wallet_pass_bind", [serial, "0".repeat(64)])).error === "not_found");
check("fel kort", (await svc("wallet_pass_bind", ["0".repeat(32), auth])).error === "not_found");
check("tomt", (await svc("wallet_pass_bind", [null, null])).error === "not_found");
await svc("wallet_pass_synced", [serial, { n: 1, of: 5 }]);
r = await svc("wallet_web_card", [N, "andra"]);
check("synkat läge sparas", r.passes.find((p) => p.platform === "google").state.n === 1);
await db.exec("update cafes set active = false where slug = 'andra'");
check("stängt ställe: länken fungerar inte", (await svc("wallet_pass_bind", [serial, auth])).error === "not_found");
await db.exec("update cafes set active = true where slug = 'andra'");
// Spärren: 300 nya kort senaste timmen
await db.exec(`do $$ declare i int; u uuid; begin
  for i in 1..300 loop
    insert into users(device_id) values ('w_' || md5('spam' || i)) returning id into u;
    insert into wallet_passes(user_id, card_id, platform, serial, auth_token)
      values (u, (select id from cafes where slug = 'andra'), 'google', md5('s' || i), md5('a' || i) || md5('b' || i));
  end loop; end $$;`);
await svc("wallet_web_tap", [W(11), "andra-qwe98765"]);
check("spärren: högst 300 nya Wallet-kort i timmen", (await svc("wallet_pass_ensure", [W(11), "andra", "google"])).error === "busy");
check("…befintliga kort fungerar ändå", (await svc("wallet_pass_ensure", [N, "andra", "google"])).ok === true);
await db.exec("update wallet_passes set created_at = now() - interval '2 hours'");
check("…och efter en timme går det igen", (await svc("wallet_pass_ensure", [W(11), "andra", "google"])).created === true);
// Raderad kund tar med sig sina Wallet-kort
const passesBefore = await val("select count(*)::int from wallet_passes");
await db.exec(`delete from users where device_id = '${N}'`);
check("kundrad raderad → Wallet-korten raderas", (await val("select count(*)::int from wallet_passes")) === passesBefore - 2);

// --- Behörigheter -------------------------------------------------------------------------------
const FNS = [
  ["wallet_card_state", "'w_1', null::uuid"], ["wallet_web_tap", "'w_1', 'x'"], ["wallet_web_card", "'w_1', 'x'"],
  ["wallet_web_save", "'w_1', 'x', null"], ["wallet_web_cancel", "'w_1', 'x'"], ["wallet_web_redeem", "'w_1', 'x', 'x', null"],
  ["wallet_pass_ensure", "'w_1', 'x', 'google'"], ["wallet_pass_bind", "'x', 'y'"], ["wallet_pass_synced", "'x', '{}'::jsonb"],
];
for (const role of ["anon", "authenticated"]) {
  await db.exec(`set role ${role}`);
  for (const [fn, args] of FNS) {
    check(`${role} kan inte köra ${fn}`, (await err(`select public.${fn}(${args})`))?.includes("permission denied"));
  }
  check(`${role} kan inte läsa wallet_passes`, (await err("select * from public.wallet_passes"))?.includes("permission denied"));
  await db.exec("reset role");
}
await db.exec("set role service_role");
for (const [fn, args] of FNS) check(`service_role kör ${fn}`, (await err(`select public.${fn}(${args})`)) === null);
await db.exec("reset role");
r = await db.query(`select p.proname, p.prosecdef, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and (p.proname like 'wallet_web_%' or p.proname like 'wallet_pass_%' or p.proname = 'wallet_card_state')`);
check("nio funktioner, alla security definer med tom search_path",
  r.rows.length === 9 && r.rows.every((x) => x.prosecdef && String(x.proconfig) === "search_path=\"\""), JSON.stringify(r.rows.map((x) => x.proconfig)));
// Appens anrop påverkas inte av webbens gräns
const APP = "d_appenstelefon1";
await db.exec("set role anon");
r = (await db.query("select public.tap_token($1, 'testkafe-abc12345') as r", [APP])).rows[0].r;
check("appen stämplar som förut", r.ok === true);
await db.exec("reset role");
await moveStamps(APP, startOfToday);
await db.exec("set role anon");
r = (await db.query("select public.tap_token($1, 'testkafe-abc12345') as r", [APP])).rows[0].r;
check("appen har ingen dygnsgräns (bara butikens väntetid)", r.ok === true && r.stamps === 2);
await db.exec("reset role");

console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
