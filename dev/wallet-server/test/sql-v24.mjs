// PGlite-test av v24 (minsta ordervärde) ovanpå v23, med panelens sessioner ur v5 + v18
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
process.env.MAXV = "23";   // kopian byggs av läget före v24
const { setup23 } = await import("./sql-v23.mjs");
import { fingerprints, PROD } from "./prod/build.mjs";
const R = "/home/claude/tappass/";
const pick = (file, name) => { const s = readFileSync(R + file, "utf8"); const m = new RegExp(`create or replace function public\\.${name}\\s*\\([\\s\\S]*?(\\$[a-z_]*\\$)[\\s\\S]*?\\1;`, "i").exec(s); if (!m) throw new Error("saknar " + name); return m[0]; };
const { db, sql: v23 } = await setup23(); await db.exec(v23);
await db.exec(`create table public.merchant_sessions (token_hash text primary key, cafe_id uuid not null references public.cafes(id) on delete cascade,
  created_at timestamptz not null default now(), last_used_at timestamptz not null default now(), expires_at timestamptz not null, via_session text);
  alter table public.merchant_sessions enable row level security;
  drop policy if exists cafes_read on public.cafes; create policy cafes_read on public.cafes for select using (active = true);`);
await db.exec(pick("supabase_migration_v5_cooldown_login.sql", "merchant_token_hash")); await db.exec(pick("supabase_migration_v18_kedjor.sql", "merchant_session_cafe"));
const sql = readFileSync(R + "supabase_migration_v24_minsta_kop.sql", "utf8");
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
const changed = Object.keys(fp1).filter((n) => fp0[n] && fp0[n] !== fp1[n]), nya = Object.keys(fp1).filter((n) => !fp0[n]);
check("bara tag_public_info är omskriven", changed.join() === "tag_public_info" && Object.keys(PROD).filter((n) => n !== "tag_public_info").every((n) => fp0[n] === fp1[n]), changed.join());
check("nya funktioner", nya.sort().join() === "merchant_get_min_order,merchant_set_min_order,wallet_sync_cafe", nya.map((n) => n + " " + fp1[n]).join(", ") + ", tag_public_info " + fp1.tag_public_info);
check("vakten känner igen den nya versionen", sql.includes(`'${fp1.tag_public_info}'`));
const vakt = sql.match(/do \$vakt\$[\s\S]*?end \$vakt\$;/)[0];
for (const [n, d] of [["tag_public_info", "public.tag_public_info(p_token text) returns jsonb"], ["wallet_sync_user", "public.wallet_sync_user(p_user uuid, p_card uuid) returns void"]]) {
  await db.exec("begin"); await db.exec(`create or replace function ${d} language sql as $$ select null${d.endsWith("void") ? "" : "::jsonb"} $$`);
  check("vakten stoppar okänt innehåll i " + n, /oväntat innehåll/.test(await err(vakt) ?? "")); await db.exec("rollback");
}
await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers, is_chain)
  values ('kafe', 'Kaféet', 'Café', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Kaffe', 'Kaffe', 4, 10, '[{"at":2,"text":"Kaka"}]', false),
         ('bar', 'Baren', 'Bar', 'Lidingö', 'B', '#2255AA', '#eee', '#333', 'Bulle', 'Bulle', 5, 10, '[]', false),
         ('kedjan', 'Kedjan', 'Café', 'Stockholm', 'C', '#2255AA', '#eee', '#333', 'Te', 'Te', 5, 10, '[]', true);
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers, chain_id, own_card)
  select x.s, x.s, 'Café', 'Söder', 'S', '#111111', '#eee', '#333', 'X', 'X', 5, 10, '[]', c.id, x.o from cafes c, (values ('soder', false), ('norr', true)) x(s, o) where c.slug = 'kedjan';
  insert into tags(cafe_id, token) select id, slug || '-abc12345' from cafes where slug in ('kafe','bar','soder','norr');
  update wallet_settings set value = '0' where name = 'web_stamps_per_day';`);
for (const s of ["kafe", "bar", "kedjan", "soder", "norr"]) await db.query("insert into merchant_sessions(token_hash, cafe_id, expires_at) select public.merchant_token_hash($1), id, now() + interval '1 day' from cafes where slug = $2", ["nyckel-" + s, s]);
const get = (s) => anon("select public.merchant_get_min_order($1)", ["nyckel-" + s]), set = (s, kr) => anon("select public.merchant_set_min_order($1, $2)", ["nyckel-" + s, kr]);
const calls = async () => { const n = await val("select count(*)::int from net.calls"); await db.exec("delete from net.calls"); return n; };
const APP = "d_app_telefon_1", W = "w_" + "1".repeat(32), W2 = "w_" + "2".repeat(32);
const tap = (d, s) => anon("select public.tap_token($1, $2)", [d, s + "-abc12345"]);
const info = (s) => anon("select public.tag_public_info($1)", [s + "-abc12345"]);

// Panelen
check("ingen regel från början", (await get("kafe")).ok && (await get("kafe")).min_order_kr === null && !("managed_by_chain" in (await get("kafe"))));
check("okänd session nekas", (await anon("select public.merchant_get_min_order('fel')")).error === "bad_session" && (await anon("select public.merchant_set_min_order('fel', 100)")).error === "bad_session" && (await anon("select public.merchant_set_min_order(null, 100)")).error === "bad_session");
let r = await set("kafe", 120);
check("120 kr sparas", r.ok && r.min_order_kr === 120 && (await get("kafe")).min_order_kr === 120 && (await val("select min_order_kr from cafes where slug = 'bar'")) === null);
for (const v of [1, 1000, 10000]) check(v + " kr går", (await set("kafe", v)).min_order_kr === v);
for (const v of [-1, 10001, 2000000000]) check(v + " kr nekas, det gamla är kvar", (await set("kafe", v)).error === "invalid_value" && (await get("kafe")).min_order_kr === 10000);
check("0 tar bort regeln", (await set("kafe", 0)).min_order_kr === null); await set("kafe", 50);
check("tomt tar bort regeln", (await set("kafe", null)).ok && (await get("kafe")).min_order_kr === null);
check("tabellen nekar 0 och minus", /cafes_min_order_kr_check/.test(await err("update cafes set min_order_kr = 0 where slug = 'kafe'") ?? "") && /cafes_min_order_kr_check/.test(await err("update cafes set min_order_kr = -5 where slug = 'kafe'") ?? ""));
// Kedjan
check("ställe i kedja kan inte ändra", (await set("soder", 90)).error === "chain_managed");
check("huvudkontot ändrar", (await set("kedjan", 90)).min_order_kr === 90);
const so = await get("soder"); check("stället ser kedjans regel", so.min_order_kr === 90 && so.managed_by_chain === true && so.chain_name === "Kedjan");
check("ställe med eget kort har egen regel", (await get("norr")).min_order_kr === null && (await set("norr", 70)).min_order_kr === 70);
// Kunden
await set("kafe", 120); await tap(APP, "kafe"); await tap(APP, "bar"); await tap(APP, "soder");
const w = Object.fromEntries((await anon("select public.load_wallet($1)", [APP])).map((x) => [x.cafe.slug, x]));
check("stämpeln fungerar som förut", w.kafe.stamps === 1 && w.bar.stamps === 1);
check("appen får regeln på kortet", w.kafe.cafe.min_order_kr === 120 && w.bar.cafe.min_order_kr === null && w.kedjan.cafe.min_order_kr === 90);
check("appen får regeln i listan", (await anon("select min_order_kr from cafes where slug = 'kafe'")) === 120);
await db.exec("set role anon"); await err("update cafes set min_order_kr = 5 where slug = 'kafe'"); await db.exec("reset role");
check("kunden kan inte ändra regeln", (await val("select min_order_kr from cafes where slug = 'kafe'")) === 120);
check("Ta stämpeln visar regeln", (await info("kafe")).min_order_kr === 120 && (await info("bar")).min_order_kr === null && (await info("soder")).min_order_kr === 90 && (await info("soder")).chain === "Kedjan" && (await info("norr")).min_order_kr === 70);
check("okänd stämpel som förut", JSON.stringify(await info("finns-inte")) === '{"ok":false}');
// Wallet-korten
await svc("select public.wallet_web_tap($1, 'kafe-abc12345')", [W]); await svc("select public.wallet_web_tap($1, 'kafe-abc12345')", [W2]); await svc("select public.wallet_web_tap($1, 'bar-abc12345')", [W]);
await calls(); await set("kafe", 130);
check("utan Wallet-kort: inget anrop", (await calls()) === 0);
const g1 = await svc("select public.wallet_pass_ensure($1, 'kafe', 'google')", [W]); await svc("select public.wallet_pass_ensure($1, 'kafe', 'apple')", [W]);
await svc("select public.wallet_pass_ensure($1, 'kafe', 'apple')", [W2]); await svc("select public.wallet_pass_ensure($1, 'bar', 'google')", [W]);
await calls(); await set("kafe", 140);
const rows = (await db.query("select url, body from net.calls")).rows;
check("ändring: ett anrop per kund, bara ställets kort", rows.length === 2 && rows.every((x) => /\/wallet\/sync$/.test(x.url)) && rows.some((x) => x.body.serial === g1.serial && x.body.k === g1.auth_token)); await calls();
await set("kafe", 140); check("samma värde: inget anrop", (await calls()) === 0);
await db.exec("update cafes set reward_text = 'Nytt' where slug = 'kafe'"); check("andra ändringar: inget anrop", (await calls()) === 0);
await set("kafe", 0); check("borttagen regel: korten uppdateras", (await calls()) === 2);
check("webbkortet får regeln", (await set("kafe", 150)).ok && (await svc("select public.wallet_web_card($1, 'kafe')", [W])).card.cafe.min_order_kr === 150); await calls();
await db.exec("create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language plpgsql as $$ begin raise exception 'nere'; end $$");
check("ett fel i Wallet stoppar inte inställningen", (await set("kafe", 160)).min_order_kr === 160 && (await val("select min_order_kr from cafes where slug = 'kafe'")) === 160);
await db.exec("update cafes set active = false where slug = 'bar'"); check("avstängt ställe kan inte ändra", (await set("bar", 10)).error === "bad_session");
// Behörigheter
for (const role of ["anon", "authenticated"]) {
  check(role + " når inte triggerfunktionen", /permission denied|trigger functions can only be called/.test(await (async () => { await db.exec("set role " + role); const m = await err("select public.wallet_sync_cafe()"); await db.exec("reset role"); return m; })() ?? "") && (await val(`select has_function_privilege('${role}', 'public.wallet_sync_cafe()', 'execute')`)) === false);
  check(role + " når panelens funktioner", (await val(`select has_function_privilege('${role}', 'public.merchant_get_min_order(text)', 'execute') and has_function_privilege('${role}', 'public.merchant_set_min_order(text, integer)', 'execute') and has_function_privilege('${role}', 'public.tag_public_info(text)', 'execute')`)) === true);
}
console.log(`\n${ok} OK, ${fail} FEL   md5 ${createHash("md5").update(sql).digest("hex")}  ${Buffer.byteLength(sql)} byte`); process.exit(fail ? 1 : 0);
