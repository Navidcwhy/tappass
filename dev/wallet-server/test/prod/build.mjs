// Bygger en PGlite-kopia av produktionens delar som stämpling, inlösen och Wallet berör:
// tabellerna i tables.sql (ur pg_catalog) och funktionerna ur repots migreringar, där den
// senaste definitionen av varje funktion tas och jämförs med produktionens md5(prosrc).
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "node:fs";

const REPO = "/home/claude/tappass";

// md5(prosrc) i produktion, hämtat 2026-12-16 (de första 8 tecknen)
export const PROD = {
  cancel_saved_reward: "9da1c5e5", card_of: "53f38883", current_saved_code: "b861e638",
  gen_redeem_code: "78c1e0d6", invite_grant: "c32571b6", invite_on_stamp: "c2d0b32c",
  load_wallet: "174ba418", quiet_hours_active: "c9c1b217", redeem_by_tap: "7fabbb1a",
  reward_label: "49736ab6", reward_value: "a627b831", save_reward: "3ffac2b0",
  sdm_verify: "78fb7064", stamps_set_place: "b7471e07", stamps_since_last_redeem: "88e98c3d",
  sthlm_midnight: "db1f3efd", sthlm_today: "4af3a197", tag_public_info: "236cd5ba",
  tap_token: "82051eb7", tap_token_core: "2f765e58",
  wallet_secret: "d50b8e84", wallet_secret_init: "f04ff89e",
};
// Hjälpfunktioner till sdm_verify (fingeravtryck enligt CLAUDE.md, v17)
const EXTRA = ["aes_cmac", "sdm_aes", "sdm_bits", "sdm_bytes"];

function migrationFiles() {
  const files = readdirSync(REPO).filter((f) => /^supabase_(schema|migration_v\d+.*)\.sql$/.test(f) && !/_v3\.sql$/.test(f));
  const ver = (f) => (f === "supabase_schema.sql" ? 1 : Number(f.match(/_v(\d+)/)[1]));
  return files.filter((f) => ver(f) <= Number(process.env.MAXV ?? 999)).sort((a, b) => ver(a) - ver(b)).map((f) => `${REPO}/${f}`);
}

// Senaste "create or replace function public.<namn>(" i filerna, till och med avslutande semikolon
function extract(name) {
  let found = null;
  const head = new RegExp(`create\\s+or\\s+replace\\s+function\\s+public\\.${name}\\s*\\(`, "gi");
  for (const file of migrationFiles()) {
    const src = readFileSync(file, "utf8");
    let m;
    while ((m = head.exec(src))) {
      const start = m.index;
      const open = src.slice(start).match(/\$([A-Za-z_]*)\$/);
      if (!open) continue;
      const tag = open[0];
      const bodyStart = start + open.index + tag.length;
      const close = src.indexOf(tag, bodyStart);
      const semi = src.indexOf(";", close + tag.length);
      found = { file, sql: src.slice(start, semi + 1) };
    }
  }
  if (!found) throw new Error(`hittar inte ${name}`);
  return found;
}

export async function makeDb() {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create schema extensions; create extension pgcrypto schema extensions;
    grant usage on schema extensions to anon, authenticated, service_role;
    create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create schema vault;
    create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, description text, secret text not null);
    create view vault.decrypted_secrets as select id, name, description, secret as decrypted_secret from vault.secrets;
    create function vault.create_secret(new_secret text, new_name text default null, new_description text default '')
      returns uuid language sql as $$ insert into vault.secrets(secret, name, description) values (new_secret, new_name, new_description) returning id $$;
  `);
  await db.exec(readFileSync(new URL("./tables.sql", import.meta.url), "utf8").replace(/^CREATE TRIGGER.*$/gm, ""));
  const made = {};
  for (const name of [...Object.keys(PROD), ...EXTRA]) {
    // gen_redeem_code ändrades för hand i produktionen (samma logik, annan indragning):
    // definitionen är hämtad med pg_get_functiondef 2026-12-16
    const { file, sql } = name === "gen_redeem_code"
      ? { file: "prod/gen_redeem_code.json", sql: JSON.parse(readFileSync(new URL("./gen_redeem_code.json", import.meta.url), "utf8")) }
      : extract(name);
    await db.exec(sql);
    made[name] = file.split("/").pop();
  }
  // Triggrarna efter funktionerna
  for (const line of readFileSync(new URL("./tables.sql", import.meta.url), "utf8").split("\n")) {
    if (line.startsWith("CREATE TRIGGER")) await db.exec(line);
  }
  // Samma behörigheter som produktionen för de stängda funktionerna
  await db.exec(`
    revoke execute on function public.tap_token_core(text, text) from public, anon, authenticated;
    revoke execute on function public.wallet_secret(text) from public, anon, authenticated;
    revoke execute on function public.wallet_secret_init(text, text) from public, anon, authenticated;
  `);
  return { db, made };
}

export async function fingerprints(db) {
  const r = await db.query(`select p.proname, left(md5(p.prosrc), 8) as md5 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`);
  return Object.fromEntries(r.rows.map((x) => [x.proname, x.md5]));
}
