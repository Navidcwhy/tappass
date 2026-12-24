-- v23: Wallet som tillval i appen.
--
-- Kunden samlar i appen och kan välja att också ha kortet i Google Wallet eller Apple Wallet.
-- Samma kort, samma stämplar: appens stämplar uppdaterar kortet sedan v22 (/sync).
--
-- wallet_app_status  – appen frågar vilka kort som kan läggas till (öppen för appen)
-- wallet_app_ensure  – Edge Function "wallet" (/app/google, /app/apple) skapar kortet (bara service_role)
-- wallet_pass_ensure – godtar nu även appens id (förut bara webbens); webben är oförändrad
--
-- Erbjuds bara när Wallet är på: <plattform>_wallet_live = '1' i wallet_settings. Ett ställe kan ha
-- ett eget värde, t.ex. apple_wallet_live_tappass_test = '1' (bindestreck blir _), för test.
--
-- Kräver v22. Körs via kopplingen; filen går att köra igen.

-- 0. Vakt
do $vakt$
declare
  v text;
begin
  select left(md5(p.prosrc), 8) into v from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname = 'wallet_pass_ensure';
  if v is null or v not in ('c9df1aab', 'c538b1ed') then
    raise exception 'v23: wallet_pass_ensure har oväntat innehåll (%)', coalesce(v, 'saknas');
  end if;
end $vakt$;

-- 1. Är Wallet på för stället? -----------------------------------------------------------------------
create or replace function public.wallet_live(p_platform text, p_slug text)
 returns boolean language sql stable security definer set search_path to ''
as $function$
  select coalesce(
    (select s.value from public.wallet_settings s
      where s.name = p_platform || '_wallet_live_' || replace(lower(p_slug), '-', '_')),
    (select s.value from public.wallet_settings s where s.name = p_platform || '_wallet_live'),
    '0') = '1';
$function$;

-- 2. Kortet för en kund (v22 + appens id) ------------------------------------------------------------
create or replace function public.wallet_pass_ensure(p_device text, p_slug text, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user    uuid;
  v_card    uuid;
  v_state   jsonb;
  v_pass    public.wallet_passes%rowtype;
  v_created boolean := false;
  v_device  text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$'
     and (coalesce(length(p_device), 0) not between 8 and 100   -- v23: appens id godtas också
          or p_device like 'w\_%' or p_device like 'raderad\_%') then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  if p_platform is null or p_platform not in ('google', 'apple') then
    return jsonb_build_object('ok', false, 'error', 'bad_platform');
  end if;
  v_device := public.wallet_device(p_device);      -- v22: webbläsaren kan höra till en kund i appen
  select id into v_user from public.users where device_id = v_device;
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  if v_user is null or v_card is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  v_state := public.wallet_card_state(v_device, v_card);
  if jsonb_typeof(v_state->'card') is distinct from 'object' then
    return jsonb_build_object('ok', false, 'error', 'no_card');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('tappass:wallet:' || v_device, 0));
  select * into v_pass from public.wallet_passes
   where user_id = v_user and card_id = v_card and platform = p_platform
   order by created_at limit 1;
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
         || public.wallet_card_state(v_device, v_card);
end $function$
;

-- 3. Appen: vilka kort kan läggas till? --------------------------------------------------------------
-- { ok, cards: { "<slug>": { google: "add" | "added" | null, apple: … } } }
-- added = kortet finns redan (Apple: på minst en iPhone). null = Wallet är inte på.
create or replace function public.wallet_app_status(p_device_id text)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare
  v_user  uuid;
  v_cards jsonb;
begin
  if coalesce(length(p_device_id), 0) < 8 or length(p_device_id) > 100
     or p_device_id ~ '^w_[a-f0-9]{32}$' or p_device_id like 'raderad\_%' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  select u.id into v_user from public.users u where u.device_id = p_device_id;
  select coalesce(jsonb_object_agg(c.slug, jsonb_build_object(
           'google', case when not public.wallet_live('google', c.slug) then null
                          when exists (select 1 from public.wallet_passes w
                                        where w.user_id = v_user and w.card_id = c.id and w.platform = 'google') then 'added'
                          else 'add' end,
           'apple', case when not public.wallet_live('apple', c.slug) then null
                         when exists (select 1 from public.wallet_passes w
                                        join public.wallet_apple_devices d on d.pass_id = w.id
                                       where w.user_id = v_user and w.card_id = c.id and w.platform = 'apple') then 'added'
                         else 'add' end)), '{}'::jsonb)
    into v_cards
    from public.cafes c
   where c.active = true
     and exists (select 1 from public.stamps s where s.user_id = v_user and s.cafe_id = c.id);
  return jsonb_build_object('ok', true, 'cards', v_cards);
end $function$;

-- 4. Appen: skapa kortet (via Edge Function) ---------------------------------------------------------
create or replace function public.wallet_app_ensure(p_device_id text, p_slug text, p_platform text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
begin
  if p_device_id ~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  if p_platform is null or p_platform not in ('google', 'apple') then
    return jsonb_build_object('ok', false, 'error', 'bad_platform');
  end if;
  if not public.wallet_live(p_platform, lower(btrim(coalesce(p_slug, '')))) then
    return jsonb_build_object('ok', false, 'error', 'not_live');
  end if;
  return public.wallet_pass_ensure(p_device_id, p_slug, p_platform);
end $function$;

-- 5. Behörigheter ------------------------------------------------------------------------------------
revoke execute on function public.wallet_live(text, text) from public, anon, authenticated;
grant execute on function public.wallet_live(text, text) to service_role;
revoke execute on function public.wallet_pass_ensure(text, text, text) from public, anon, authenticated;
grant execute on function public.wallet_pass_ensure(text, text, text) to service_role;
revoke execute on function public.wallet_app_ensure(text, text, text) from public, anon, authenticated;
grant execute on function public.wallet_app_ensure(text, text, text) to service_role;
revoke execute on function public.wallet_app_status(text) from public;
grant execute on function public.wallet_app_status(text) to anon, authenticated;
