-- v19 (Wallet, steg 1): nycklar för Google Wallet och Apple Wallet.
-- De privata nycklarna skapas av Edge Function "wallet", sparas i Vault och lämnar aldrig servern.
-- wallet_settings har publika värden: Googles certifikat, Apples CSR, utgivar-ID och tjänstekontots adress.
-- Allt är stängt för appen och webben (anon/authenticated); bara service_role (Edge Function) kommer åt.

create table if not exists public.wallet_settings (
  name       text primary key check (name ~ '^[a-z0-9_]{2,60}$'),
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.wallet_settings enable row level security;
revoke all on table public.wallet_settings from anon, authenticated;

create or replace function public.wallet_secret(p_name text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.decrypted_secret
  from vault.decrypted_secrets s
  where p_name in ('wallet_google_key', 'wallet_apple_key')
    and s.name = p_name
$$;

create or replace function public.wallet_secret_init(p_name text, p_value text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_name not in ('wallet_google_key', 'wallet_apple_key') then
    raise exception 'invalid_name';
  end if;
  if p_value is null or p_value not like '-----BEGIN PRIVATE KEY-----%' then
    raise exception 'invalid_value';
  end if;
  perform pg_advisory_xact_lock(hashtext('tappass:wallet:' || p_name));
  if exists (select 1 from vault.secrets where name = p_name) then
    return false;
  end if;
  perform vault.create_secret(p_value, p_name, 'TapPass Wallet: privat nyckel, skapad av Edge Function wallet');
  return true;
end;
$$;

revoke all on function public.wallet_secret(text) from public, anon, authenticated;
revoke all on function public.wallet_secret_init(text, text) from public, anon, authenticated;
grant execute on function public.wallet_secret(text) to service_role;
grant execute on function public.wallet_secret_init(text, text) to service_role;
