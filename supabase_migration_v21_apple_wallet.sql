-- v21: Wallet steg 3 – Apple Wallet. Apples webbtjänst för kortuppdateringar.
--
-- Kortet (.pkpass) byggs och signeras i Edge Function "wallet". När kunden lägger till kortet
-- registrerar iPhonen sig hos webbtjänsten (deviceLibraryIdentifier + pushToken). När kortet
-- ändras skickar Edge Function en tom push via APNs, och iPhonen hämtar det nya kortet.
-- Allt här anropas bara med service_role; appen och webbläsaren kommer inte åt något.
--
-- Wallet-kortets läge ligger som förut i wallet_passes.state. För Apple-kort sätter Edge
-- Function även state.t (millisekunder sedan 1970) vid varje ändring; det är "passesUpdatedSince".

-- 1. iPhones som har kortet -------------------------------------------------------------------
create table if not exists public.wallet_apple_devices (
  device_lib text not null check (device_lib ~ '^[A-Za-z0-9._-]{1,128}$'),
  pass_id    uuid not null references public.wallet_passes(id) on delete cascade,
  push_token text not null check (push_token ~ '^[A-Fa-f0-9]{16,200}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (device_lib, pass_id)
);
create index if not exists wallet_apple_devices_pass_idx on public.wallet_apple_devices (pass_id);
alter table public.wallet_apple_devices enable row level security;
revoke all on table public.wallet_apple_devices from anon, authenticated;

-- Knappen "Lägg till i Apple Wallet" visas för alla först när den här sätts till '1'
insert into public.wallet_settings(name, value) values ('apple_wallet_live', '0')
  on conflict (name) do nothing;

-- 2. Apples kort: serienummer + nyckel → Apple-kortet ------------------------------------------
create or replace function public.wallet_apple_pass(p_serial text, p_auth text)
 returns public.wallet_passes language sql stable security definer set search_path to ''
as $function$
  select w.* from public.wallet_passes w
   where w.platform = 'apple'
     and w.serial = lower(btrim(coalesce(p_serial, '')))
     and w.auth_token = lower(btrim(coalesce(p_auth, '')))
$function$;

-- 3. Registrera och avregistrera en iPhone ----------------------------------------------------
-- Svar: 'created', 'exists' eller 'unauthorized'. Högst 10 iPhones per kort.
create or replace function public.wallet_apple_register(p_device_lib text, p_serial text, p_auth text, p_push text)
 returns text language plpgsql security definer set search_path to ''
as $function$
declare
  v_pass public.wallet_passes%rowtype;
begin
  select * into v_pass from public.wallet_apple_pass(p_serial, p_auth);
  if v_pass.id is null then return 'unauthorized'; end if;
  if coalesce(p_device_lib, '') !~ '^[A-Za-z0-9._-]{1,128}$' or coalesce(p_push, '') !~ '^[A-Fa-f0-9]{16,200}$' then
    return 'bad_input';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('tappass:apple:' || v_pass.id::text, 0));
  if exists (select 1 from public.wallet_apple_devices where device_lib = p_device_lib and pass_id = v_pass.id) then
    update public.wallet_apple_devices set push_token = p_push, updated_at = now()
     where device_lib = p_device_lib and pass_id = v_pass.id;
    return 'exists';
  end if;
  if (select count(*) from public.wallet_apple_devices where pass_id = v_pass.id) >= 10 then
    return 'too_many';
  end if;
  insert into public.wallet_apple_devices(device_lib, pass_id, push_token) values (p_device_lib, v_pass.id, p_push);
  return 'created';
end $function$;

create or replace function public.wallet_apple_unregister(p_device_lib text, p_serial text, p_auth text)
 returns text language plpgsql security definer set search_path to ''
as $function$
declare
  v_pass public.wallet_passes%rowtype;
begin
  select * into v_pass from public.wallet_apple_pass(p_serial, p_auth);
  if v_pass.id is null then return 'unauthorized'; end if;
  delete from public.wallet_apple_devices where device_lib = coalesce(p_device_lib, '') and pass_id = v_pass.id;
  return 'ok';
end $function$;

-- 4. Vilka kort på en iPhone har ändrats sedan p_since (state.t i ms) --------------------------
create or replace function public.wallet_apple_updated(p_device_lib text, p_since bigint)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  with mine as (
    select w.serial, coalesce((w.state->>'t')::bigint, 0) as t
      from public.wallet_apple_devices d
      join public.wallet_passes w on w.id = d.pass_id
     where d.device_lib = coalesce(p_device_lib, '')
  )
  select jsonb_build_object(
    'serials', coalesce((select jsonb_agg(serial order by serial) from mine where t > coalesce(p_since, -1)), '[]'::jsonb),
    'last', coalesce((select max(t) from mine), 0),
    'registered', exists (select 1 from mine))
$function$;

-- 5. Pushtoken för ett kort, och borttagning av en token som Apple säger är ogiltig -------------
create or replace function public.wallet_apple_tokens(p_serial text)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  select coalesce(jsonb_agg(distinct d.push_token), '[]'::jsonb)
    from public.wallet_apple_devices d
    join public.wallet_passes w on w.id = d.pass_id
   where w.serial = p_serial and w.platform = 'apple'
$function$;

create or replace function public.wallet_apple_drop_token(p_push text)
 returns void language sql security definer set search_path to ''
as $function$
  delete from public.wallet_apple_devices where push_token = p_push;
$function$;

-- 6. Behörigheter: bara service_role ----------------------------------------------------------
revoke execute on function public.wallet_apple_pass(text, text) from public, anon, authenticated;
revoke execute on function public.wallet_apple_register(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.wallet_apple_unregister(text, text, text) from public, anon, authenticated;
revoke execute on function public.wallet_apple_updated(text, bigint) from public, anon, authenticated;
revoke execute on function public.wallet_apple_tokens(text) from public, anon, authenticated;
revoke execute on function public.wallet_apple_drop_token(text) from public, anon, authenticated;
grant execute on function public.wallet_apple_pass(text, text) to service_role;
grant execute on function public.wallet_apple_register(text, text, text, text) to service_role;
grant execute on function public.wallet_apple_unregister(text, text, text) to service_role;
grant execute on function public.wallet_apple_updated(text, bigint) to service_role;
grant execute on function public.wallet_apple_tokens(text) to service_role;
grant execute on function public.wallet_apple_drop_token(text) to service_role;
grant select, insert, update, delete on table public.wallet_apple_devices to service_role;
