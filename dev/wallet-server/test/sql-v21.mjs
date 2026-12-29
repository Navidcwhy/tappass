// PGlite-test av v21 (Apples webbtjänst) ovanpå v20 och produktionens funktioner.
import { readFileSync } from "node:fs";
import { makeDb, fingerprints, PROD } from "./prod/build.mjs";

const { db } = await makeDb();
let ok = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? ok++ : fail++; console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`); };
const val = async (sql, params = []) => Object.values((await db.query(sql, params)).rows[0])[0];
const err = async (sql, params = []) => { try { await db.query(sql, params); return null; } catch (e) { return e.message; } };
const V20 = readFileSync(new URL("../supabase/migration_v20_wallet_kort.sql", import.meta.url), "utf8");
const V21 = readFileSync("/home/claude/tappass/supabase_migration_v21_apple_wallet.sql", "utf8");

await db.exec(V20);
const fp20 = await fingerprints(db);
const wallet20 = async () => (await db.query(`select proname, md5(prosrc) m from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and proname like 'wallet\\_%' and proname not like 'wallet\\_apple\\_%' order by 1`)).rows.map((r) => `${r.proname}:${r.m}`).join(",");
const w20 = await wallet20();
await db.exec(V21);
await db.exec(V21);
check("filen går att köra två gånger", true);
const fp21 = await fingerprints(db);
check("produktionens funktioner är orörda", Object.keys(PROD).every((n) => fp20[n] === fp21[n]));
check("v20:s Wallet-funktioner är orörda", w20 === await wallet20());
check("apple_wallet_live finns och är av", (await val(`select value from wallet_settings where name = 'apple_wallet_live'`)) === "0");

await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds)
  values ('testkafe', 'Testkaféet', 'Café', 'Lidingö', 'T', '#8E3B24', '#eee', '#333', 'Kaffe', 'Kaffe', 3, 10);
  insert into tags(cafe_id, token) select id, 'testkafe-abc12345' from cafes where slug = 'testkafe';
`);
const dev = "w_" + "1".repeat(32);
const svc = async (sql, params = []) => { await db.exec("set role service_role"); try { return await val(sql, params); } finally { await db.exec("reset role"); } };
await svc(`select public.wallet_web_tap($1, 'testkafe-abc12345')`, [dev]);
const g = await svc(`select public.wallet_pass_ensure($1, 'testkafe', 'google')`, [dev]);
const a = await svc(`select public.wallet_pass_ensure($1, 'testkafe', 'apple')`, [dev]);
check("Apple-kort skapas med wallet_pass_ensure", a.ok && /^[a-f0-9]{32}$/.test(a.serial) && a.serial !== g.serial);

const reg = (lib, serial, auth, push) => svc(`select public.wallet_apple_register($1, $2, $3, $4)`, [lib, serial, auth, push]);
const T1 = "ab".repeat(32), T2 = "cd".repeat(32);
check("fel nyckel ger unauthorized", (await reg("dev1", a.serial, "0".repeat(64), T1)) === "unauthorized");
check("Google-kortet kan inte registreras hos Apple", (await reg("dev1", g.serial, g.auth_token, T1)) === "unauthorized");
check("dålig pushtoken ger bad_input", (await reg("dev1", a.serial, a.auth_token, "xyz")) === "bad_input");
check("dåligt enhets-id ger bad_input", (await reg("dev 1", a.serial, a.auth_token, T1)) === "bad_input");
check("registrering ger created", (await reg("dev1", a.serial, a.auth_token, T1)) === "created");
check("igen ger exists", (await reg("dev1", a.serial, a.auth_token, T2)) === "exists");
check("ny token sparas", JSON.stringify(await svc(`select public.wallet_apple_tokens($1)`, [a.serial])) === JSON.stringify([T2]));
check("versaler i nyckeln godtas", (await reg("dev2", a.serial, a.auth_token.toUpperCase(), T1)) === "created");
check("två iPhones ger två tokens", (await svc(`select jsonb_array_length(public.wallet_apple_tokens($1))`, [a.serial])) === 2);
for (let i = 3; i <= 10; i++) await reg(`dev${i}`, a.serial, a.auth_token, T1);
check("högst 10 iPhones per kort", (await reg("dev11", a.serial, a.auth_token, T1)) === "too_many");

const upd = (lib, since) => svc(`select public.wallet_apple_updated($1, $2)`, [lib, since]);
let u = await upd("dev1", null);
check("okänd tid: alla kort", u.registered && u.serials.length === 1 && u.last === 0, JSON.stringify(u));
await svc(`select public.wallet_pass_synced($1, $2)`, [a.serial, JSON.stringify({ v: 1, n: 1, t: 1700000000000 })]);
u = await upd("dev1", 1700000000000);
check("inget nytt sedan senaste tiden", u.serials.length === 0 && Number(u.last) === 1700000000000, JSON.stringify(u));
u = await upd("dev1", 1699999999999);
check("ändrat efter tiden", u.serials[0] === a.serial);
check("okänd iPhone: inte registrerad", (await upd("okand", 0)).registered === false);

check("avregistrering med fel nyckel", (await svc(`select public.wallet_apple_unregister('dev1', $1, $2)`, [a.serial, "1".repeat(64)])) === "unauthorized");
check("avregistrering", (await svc(`select public.wallet_apple_unregister('dev1', $1, $2)`, [a.serial, a.auth_token])) === "ok");
check("borta efter avregistrering", (await upd("dev1", 0)).registered === false);
await svc(`select public.wallet_apple_drop_token($1)`, [T1]);
check("ogiltig token tas bort", (await svc(`select jsonb_array_length(public.wallet_apple_tokens($1))`, [a.serial])) === 0);

// Behörigheter
for (const role of ["anon", "authenticated"]) {
  await db.exec(`set role ${role}`);
  const e1 = await err(`select public.wallet_apple_register('x', $1, $2, $3)`, [a.serial, a.auth_token, T1]);
  const e2 = await err(`select * from public.wallet_apple_devices`);
  const e3 = await err(`select public.wallet_apple_tokens($1)`, [a.serial]);
  await db.exec("reset role");
  check(`${role} kommer inte åt något`, !!e1 && !!e2 && !!e3);
}
// Kortet raderas → registreringarna försvinner
await reg("devX", a.serial, a.auth_token, T1);
await db.exec(`delete from wallet_passes where serial = '${a.serial}'`);
check("raderat kort tar med sig registreringarna", (await val(`select count(*)::int from wallet_apple_devices`)) === 0);

console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
