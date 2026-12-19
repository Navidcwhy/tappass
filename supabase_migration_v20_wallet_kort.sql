-- v20: Wallet steg 2 – stämpelkortet på webben och i Google Wallet (Apple Wallet senare).
--
-- En kund utan app får ett webb-id (w_ + 32 hex) i en kaka på tappass.se. Edge Function
-- "wallet" anropar funktionerna nedan med service_role; appen och webbläsaren kommer inte åt
-- dem. Stämpling och inlösen går genom samma kärna som appen (tap_token, save_reward,
-- redeem_by_tap, cancel_saved_reward, load_wallet), så butikens panel ser allt som vanligt.
--
-- Nytt för webben: högst web_stamps_per_day stämplingar per svenskt dygn och kort med en statisk
-- tagg (adressen syns i webbläsaren och kan öppnas igen hemifrån). Dynamiska taggar (v17) räknas
-- inte, eftersom varje läsning bara godkänns en gång. Ett kort kan få ett eget värde:
-- web_stamps_per_day_<slug med _ i stället för -> (t.ex. web_stamps_per_day_tappass_test = 0).

-- 1. Kundens Wallet-kort ----------------------------------------------------------------------
-- Ett per kund, stämpelkort och plattform. serial = id hos Google/Apple; auth_token skyddar
-- länken "Öppna kortet" på kortet (och Apples webbtjänst senare).
create table if not exists public.wallet_passes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  card_id    uuid not null references public.cafes(id) on delete cascade,
  platform   text not null check (platform in ('google', 'apple')),
  serial     text not null unique check (serial ~ '^[a-f0-9]{32}$'),
  auth_token text not null check (auth_token ~ '^[a-f0-9]{64}$'),
  state      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, card_id, platform)
);
create index if not exists wallet_passes_created_idx on public.wallet_passes (created_at desc);
alter table public.wallet_passes enable row level security;
revoke all on table public.wallet_passes from anon, authenticated;

-- Webbens dygnsgräns (0 = ingen extra gräns utöver butikens väntetid)
insert into public.wallet_settings(name, value) values ('web_stamps_per_day', '1')
  on conflict (name) do nothing;

-- 2. Kortet som webben ser det ------------------------------------------------------------------
-- card = raden ur load_wallet (samma som appen får), code = sparad kod, passes = Wallet-korten
-- (med auth_token till länken på kortet – Edge Function skickar aldrig vidare passes).
create or replace function public.wallet_card_state(p_device text, p_card uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_user   uuid;
  v_card   jsonb;
  v_code   text;
  v_passes jsonb;
begin
  select id into v_user from public.users where device_id = p_device;
  if v_user is null or p_card is null then
    return jsonb_build_object('card', null, 'code', null, 'passes', '[]'::jsonb);
  end if;
  select e.value into v_card from jsonb_array_elements(public.load_wallet(p_device)) as e(value)
   where e.value->'cafe'->>'id' = p_card::text;
  select r.redeem_code into v_code from public.redemptions r
   where r.user_id = v_user and r.cafe_id = p_card and r.status = 'saved' limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('platform', w.platform, 'serial', w.serial,
                                               'auth_token', w.auth_token, 'state', w.state)
                            order by w.platform), '[]'::jsonb)
    into v_passes from public.wallet_passes w where w.user_id = v_user and w.card_id = p_card;
  return jsonb_build_object('card', v_card, 'code', v_code, 'passes', v_passes);
end $function$;

-- 3. Stämpling på webben -----------------------------------------------------------------------
create or replace function public.wallet_web_tap(p_device text, p_token text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_raw   text := lower(btrim(coalesce(p_token, '')));
  v_query text := '';
  v_token text;
  v_tag   public.tags%rowtype;
  v_card  uuid;
  v_slug  text;
  v_user  uuid;
  v_limit int;
  v_today int;
  v_res   jsonb;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  if position('?' in v_raw) > 0 then
    v_query := substr(v_raw, position('?' in v_raw) + 1);
    v_raw := left(v_raw, position('?' in v_raw) - 1);
  end if;
  v_token := regexp_replace(v_raw, '^.*/', '');   -- som tap_token: hela adressen → sista ledet
  select * into v_tag from public.tags where token = v_token and active = true;
  if v_tag.id is not null then
    v_card := public.card_of(v_tag.cafe_id);
  end if;

  -- Ett tryck i taget per webb-id (samma lås som tap_token, som tar det igen utan att vänta)
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || p_device, 0));

  if v_card is not null and not (
       exists (select 1 from public.tag_sdm s where s.tag_id = v_tag.id)
       and v_query ~ '(^|&)[ep]=[0-9a-f]{32}(&|$)' and v_query ~ '(^|&)c=[0-9a-f]{16}(&|$)') then
    select c.slug into v_slug from public.cafes c where c.id = v_card;
    v_limit := coalesce(
      (select case when s.value ~ '^[0-9]{1,3}$' then s.value::int end from public.wallet_settings s
        where s.name = 'web_stamps_per_day_' || replace(v_slug, '-', '_')),
      (select case when s.value ~ '^[0-9]{1,3}$' then s.value::int end from public.wallet_settings s
        where s.name = 'web_stamps_per_day'),
      1);
    select id into v_user from public.users where device_id = p_device;
    if v_limit > 0 and v_user is not null
       and not exists (select 1 from public.redemptions r
                        where r.user_id = v_user and r.cafe_id = v_card and r.status = 'saved') then
      select count(*) into v_today from public.stamps s
       where s.user_id = v_user and s.cafe_id = v_card and s.source = 'tap'
         and s.stamped_at >= public.sthlm_midnight(public.sthlm_today());
      if v_today >= v_limit then
        v_res := jsonb_build_object('ok', false, 'error', 'web_daily',
          'cafe', (select row_to_json(c) from public.cafes c where c.id = v_card),
          'stamps', public.stamps_since_last_redeem(v_user, v_card));
        return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
      end if;
    end if;
  end if;

  v_res := public.tap_token(p_device, p_token);
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$;

-- 4. Kortet, spara, ångra och lös in ------------------------------------------------------------
create or replace function public.wallet_web_card(p_device text, p_slug text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_card uuid;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  select public.card_of(c.id) into v_card from public.cafes c
   where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  if v_card is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$;

create or replace function public.wallet_web_save(p_device text, p_slug text, p_tier int default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_card uuid;
  v_res  jsonb;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  v_res := public.save_reward(p_device, lower(btrim(coalesce(p_slug, ''))), p_tier);
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$;

create or replace function public.wallet_web_cancel(p_device text, p_slug text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_card uuid;
  v_res  jsonb;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  v_res := public.cancel_saved_reward(p_device, lower(btrim(coalesce(p_slug, ''))));
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$;

-- Inlösen med stämpeln: token = taggen som kunden just läst (som redeem_by_tap i appen).
-- p_tier = vald mindre belöning; den sparas först och ångras om inlösen inte går igenom.
create or replace function public.wallet_web_redeem(p_device text, p_slug text, p_token text, p_tier int default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_card uuid;
  v_res  jsonb;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  select c.id into v_card from public.cafes c where c.slug = v_slug and c.active = true;
  if v_card is null then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'not_found'));
  end if;
  begin
    if p_tier is not null then
      v_res := public.save_reward(p_device, v_slug, p_tier);
      if not coalesce((v_res->>'ok')::boolean, false) then
        raise exception using errcode = 'TPW01', message = 'wallet_redeem_rollback';
      end if;
    end if;
    -- redeem_by_tap tar bara taggens kod (som appen): adressen och e/c skalas bort
    v_res := public.redeem_by_tap(p_device, v_slug,
      regexp_replace(split_part(lower(btrim(coalesce(p_token, ''))), '?', 1), '^.*/', ''));
    if not coalesce((v_res->>'ok')::boolean, false) then
      raise exception using errcode = 'TPW01', message = 'wallet_redeem_rollback';
    end if;
  exception when sqlstate 'TPW01' then
    null;   -- ett sparat val ovan ångras; v_res har svaret
  end;
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$;

-- 5. Wallet-korten ------------------------------------------------------------------------------
-- Skapar kundens Wallet-kort för ett stämpelkort (om det saknas). Kräver att kunden har kortet
-- (minst en stämpel). Högst 300 nya Wallet-kort i timmen totalt – en spärr mot missbruk.
create or replace function public.wallet_pass_ensure(p_device text, p_slug text, p_platform text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_user    uuid;
  v_card    uuid;
  v_state   jsonb;
  v_pass    public.wallet_passes%rowtype;
  v_created boolean := false;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  if p_platform is null or p_platform not in ('google', 'apple') then
    return jsonb_build_object('ok', false, 'error', 'bad_platform');
  end if;
  select id into v_user from public.users where device_id = p_device;
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  if v_user is null or v_card is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  v_state := public.wallet_card_state(p_device, v_card);
  if jsonb_typeof(v_state->'card') is distinct from 'object' then
    return jsonb_build_object('ok', false, 'error', 'no_card');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('tappass:wallet:' || p_device, 0));
  select * into v_pass from public.wallet_passes
   where user_id = v_user and card_id = v_card and platform = p_platform;
  if v_pass.id is null then
    if (select count(*) from public.wallet_passes where created_at > now() - interval '1 hour') >= 300 then
      return jsonb_build_object('ok', false, 'error', 'busy');
    end if;
    insert into public.wallet_passes(user_id, card_id, platform, serial, auth_token)
      values (v_user, v_card, p_platform, replace(gen_random_uuid()::text, '-', ''),
              replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
      returning * into v_pass;
    v_created := true;
  end if;
  return jsonb_build_object('ok', true, 'serial', v_pass.serial, 'auth_token', v_pass.auth_token,
                            'created', v_created, 'card_id', v_card)
         || public.wallet_card_state(p_device, v_card);
end $function$;

-- Länken "Öppna kortet" på Wallet-kortet: serial + auth_token → webb-id:t och kortet
create or replace function public.wallet_pass_bind(p_serial text, p_auth text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_pass   public.wallet_passes%rowtype;
  v_device text;
  v_slug   text;
begin
  select * into v_pass from public.wallet_passes where serial = lower(btrim(coalesce(p_serial, '')));
  if v_pass.id is null or v_pass.auth_token <> lower(btrim(coalesce(p_auth, ''))) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select device_id into v_device from public.users where id = v_pass.user_id;
  select slug into v_slug from public.cafes where id = v_pass.card_id and active = true;
  if v_device is null or v_slug is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'device', v_device, 'slug', v_slug, 'platform', v_pass.platform);
end $function$;

-- Edge Function sparar vad Wallet-kortet visar efter en uppdatering
create or replace function public.wallet_pass_synced(p_serial text, p_state jsonb)
 returns void language sql security definer set search_path to ''
as $function$
  update public.wallet_passes set state = coalesce(p_state, '{}'::jsonb), updated_at = now()
   where serial = p_serial;
$function$;

-- 6. Behörigheter: bara service_role (Edge Function "wallet") ------------------------------------
revoke execute on function public.wallet_card_state(text, uuid) from public, anon, authenticated;
revoke execute on function public.wallet_web_tap(text, text) from public, anon, authenticated;
revoke execute on function public.wallet_web_card(text, text) from public, anon, authenticated;
revoke execute on function public.wallet_web_save(text, text, int) from public, anon, authenticated;
revoke execute on function public.wallet_web_cancel(text, text) from public, anon, authenticated;
revoke execute on function public.wallet_web_redeem(text, text, text, int) from public, anon, authenticated;
revoke execute on function public.wallet_pass_ensure(text, text, text) from public, anon, authenticated;
revoke execute on function public.wallet_pass_bind(text, text) from public, anon, authenticated;
revoke execute on function public.wallet_pass_synced(text, jsonb) from public, anon, authenticated;
grant execute on function public.wallet_card_state(text, uuid) to service_role;
grant execute on function public.wallet_web_tap(text, text) to service_role;
grant execute on function public.wallet_web_card(text, text) to service_role;
grant execute on function public.wallet_web_save(text, text, int) to service_role;
grant execute on function public.wallet_web_cancel(text, text) to service_role;
grant execute on function public.wallet_web_redeem(text, text, text, int) to service_role;
grant execute on function public.wallet_pass_ensure(text, text, text) to service_role;
grant execute on function public.wallet_pass_bind(text, text) to service_role;
grant execute on function public.wallet_pass_synced(text, jsonb) to service_role;
