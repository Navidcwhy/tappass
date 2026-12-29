// Testdatabasen med v24 körd (ovanpå v23, med panelens sessioner som v24:s vakt kräver)
import { readFileSync } from "node:fs";
process.env.MAXV = "23";   // kopian byggs av läget före v24
const R = "/home/claude/tappass/";
const pick = (file, name) => { const s = readFileSync(R + file, "utf8"); const m = new RegExp(`create or replace function public\\.${name}\\s*\\([\\s\\S]*?(\\$[a-z_]*\\$)[\\s\\S]*?\\1;`, "i").exec(s); if (!m) throw new Error("saknar " + name); return m[0]; };
export async function setup24() {
  const { setup23 } = await import("./sql-v23.mjs");
  const { db, sql } = await setup23(); await db.exec(sql);
  await db.exec(`create table public.merchant_sessions (token_hash text primary key, cafe_id uuid not null references public.cafes(id) on delete cascade,
    created_at timestamptz not null default now(), last_used_at timestamptz not null default now(), expires_at timestamptz not null, via_session text);
    alter table public.merchant_sessions enable row level security;`);
  await db.exec(pick("supabase_migration_v5_cooldown_login.sql", "merchant_token_hash")); await db.exec(pick("supabase_migration_v18_kedjor.sql", "merchant_session_cafe"));
  await db.exec(readFileSync(R + "supabase_migration_v24_minsta_kop.sql", "utf8"));
  return { db };
}
// …och v25 ovanpå
export async function setup25() {
  const { db } = await setup24();
  await db.exec(readFileSync(R + "supabase_migration_v25_hitta_kortet.sql", "utf8"));
  return { db };
}
