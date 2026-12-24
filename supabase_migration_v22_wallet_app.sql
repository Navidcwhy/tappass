-- v22: Wallet och appen hör ihop.
--
-- 1. Flytta till appen: en kund som samlat på webben (kortet i Google eller Apple Wallet) kan föra
--    över stämplarna till appen. Webben skapar en engångskod (wallet_move_start), appen visar vad
--    som flyttas och kunden bekräftar (wallet_move_claim). Sedan är det en och samma kund:
--    Wallet-kortet, webbsidan och appen visar samma stämplar.
-- 2. Wallet-kortet följer appen och panelen: en stämpel i appen eller en kod som löses in i
--    panelen uppdaterar kortet direkt. Databasen säger till Edge Function "wallet" (/sync) via
--    pg_net när transaktionen är klar. Ett fel här stoppar aldrig en stämpling eller en inlösen.
-- 3. merge_users flyttar även Wallet-korten (förut hade de försvunnit när ett konto slås ihop).
--
-- Kräver v20 och v21. Körs via kopplingen; filen går att köra igen.

-- 0. Vakt: funktionerna som skrivs om ska ha exakt v20:s (merge_users: v16:s) eller v22:s innehåll
do $vakt$
declare
  r record;
  v text;
begin
  for r in select * from (values
      ('wallet_card_state', 'a4cf681d', 'f10d575f'),
      ('wallet_web_tap', '71d0e3cc', '436c354a'),
      ('wallet_web_card', 'cd0aebd3', 'e4e273d3'),
      ('wallet_web_save', 'e0a40ea4', '1232a980'),
      ('wallet_web_cancel', '53ab3c58', '46f34eb2'),
      ('wallet_web_redeem', '7bc5c512', '93d25158'),
      ('wallet_pass_ensure', 'cd542c85', 'c9df1aab'),
      ('wallet_pass_bind', '78ba4fac', '99caaf2e'),
      ('merge_users', '78a673da', 'e337f352')
    ) as t(namn, fore, efter) loop
    select left(md5(p.prosrc), 8) into v from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.proname = r.namn;
    if v is null or v not in (r.fore, r.efter) then
      raise exception 'v22: % har oväntat innehåll (%)', r.namn, coalesce(v, 'saknas');
    end if;
  end loop;
end $vakt$;

-- pg_net: anrop från databasen, efter att transaktionen är klar
create extension if not exists pg_net with schema extensions;

-- 1. Webbläsare som hör till en kund i appen ---------------------------------------------------
create table if not exists public.wallet_web_ids (
  device_id  text primary key check (device_id ~ '^w_[a-f0-9]{32}$'),
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists wallet_web_ids_user_idx on public.wallet_web_ids (user_id);
alter table public.wallet_web_ids enable row level security;
revoke all on table public.wallet_web_ids from anon, authenticated;

-- Engångskoder för flytten (bara kodens SHA-256 sparas)
create table if not exists public.wallet_moves (
  code_hash  text primary key check (code_hash ~ '^[a-f0-9]{64}$'),
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists wallet_moves_user_idx on public.wallet_moves (user_id);
alter table public.wallet_moves enable row level security;
revoke all on table public.wallet_moves from anon, authenticated;

-- Samma kund kan ha två Wallet-kort för samma ställe efter en flytt (två webbläsare). Båda följer med.
alter table public.wallet_passes drop constraint if exists wallet_passes_user_id_card_id_platform_key;
create index if not exists wallet_passes_user_card_idx on public.wallet_passes (user_id, card_id);

-- Webb-id → kundens id i databasen (appens id om webbläsaren är kopplad till appen)
create or replace function public.wallet_device(p_device text)
 returns text language sql stable security definer set search_path to ''
as $function$
  select coalesce(
    (select u.device_id from public.wallet_web_ids w join public.users u on u.id = w.user_id
      where w.device_id = p_device and u.device_id not like 'raderad\_%'),
    p_device);
$function$;

-- 2. Webbens funktioner (v20 + webb-id:t slås upp) -----------------------------------------------
create or replace function public.wallet_card_state(p_device text, p_card uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
                            order by w.platform, w.created_at), '[]'::jsonb)
    into v_passes from public.wallet_passes w where w.user_id = v_user and w.card_id = p_card;
  return jsonb_build_object('card', v_card, 'code', v_code, 'passes', v_passes,
                            'app', p_device !~ '^w_[a-f0-9]{32}$');   -- v22: kunden samlar i appen
end $function$
;

create or replace function public.wallet_web_tap(p_device text, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_device text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  perform set_config('tappass.web', '1', true);   -- v22: webben uppdaterar Wallet-kortet själv
  v_device := public.wallet_device(p_device);      -- v22: webbläsaren kan höra till en kund i appen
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
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || v_device, 0));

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
    select id into v_user from public.users where device_id = v_device;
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
        return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(v_device, v_card);
      end if;
    end if;
  end if;

  v_res := public.tap_token(v_device, p_token);
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(v_device, v_card);
end $function$
;

create or replace function public.wallet_web_card(p_device text, p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  return jsonb_build_object('ok', true, 'card_id', v_card) || public.wallet_card_state(public.wallet_device(p_device), v_card);
end $function$
;

create or replace function public.wallet_web_save(p_device text, p_slug text, p_tier integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_card uuid;
  v_res  jsonb;
  v_device text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  perform set_config('tappass.web', '1', true);   -- v22: webben uppdaterar Wallet-kortet själv
  v_device := public.wallet_device(p_device);      -- v22: webbläsaren kan höra till en kund i appen
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  v_res := public.save_reward(v_device, lower(btrim(coalesce(p_slug, ''))), p_tier);
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(v_device, v_card);
end $function$
;

create or replace function public.wallet_web_cancel(p_device text, p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_card uuid;
  v_res  jsonb;
  v_device text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  perform set_config('tappass.web', '1', true);   -- v22: webben uppdaterar Wallet-kortet själv
  v_device := public.wallet_device(p_device);      -- v22: webbläsaren kan höra till en kund i appen
  select c.id into v_card from public.cafes c where c.slug = lower(btrim(coalesce(p_slug, ''))) and c.active = true;
  v_res := public.cancel_saved_reward(v_device, lower(btrim(coalesce(p_slug, ''))));
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(v_device, v_card);
end $function$
;

create or replace function public.wallet_web_redeem(p_device text, p_slug text, p_token text, p_tier integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_card uuid;
  v_res  jsonb;
  v_device text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'bad_device'));
  end if;
  perform set_config('tappass.web', '1', true);   -- v22: webben uppdaterar Wallet-kortet själv
  v_device := public.wallet_device(p_device);      -- v22: webbläsaren kan höra till en kund i appen
  select c.id into v_card from public.cafes c where c.slug = v_slug and c.active = true;
  if v_card is null then
    return jsonb_build_object('result', jsonb_build_object('ok', false, 'error', 'not_found'));
  end if;
  begin
    if p_tier is not null then
      v_res := public.save_reward(v_device, v_slug, p_tier);
      if not coalesce((v_res->>'ok')::boolean, false) then
        raise exception using errcode = 'TPW01', message = 'wallet_redeem_rollback';
      end if;
    end if;
    -- redeem_by_tap tar bara taggens kod (som appen): adressen och e/c skalas bort
    v_res := public.redeem_by_tap(v_device, v_slug,
      regexp_replace(split_part(lower(btrim(coalesce(p_token, ''))), '?', 1), '^.*/', ''));
    if not coalesce((v_res->>'ok')::boolean, false) then
      raise exception using errcode = 'TPW01', message = 'wallet_redeem_rollback';
    end if;
  exception when sqlstate 'TPW01' then
    null;   -- ett sparat val ovan ångras; v_res har svaret
  end;
  return jsonb_build_object('result', v_res, 'card_id', v_card) || public.wallet_card_state(v_device, v_card);
end $function$
;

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
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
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

create or replace function public.wallet_pass_bind(p_serial text, p_auth text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if v_device is null or v_slug is null or v_device like 'raderad\_%' then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  -- v22: kunden samlar i appen. Webbläsaren får ett eget webb-id, aldrig appens id.
  if v_device !~ '^w_[a-f0-9]{32}$' then
    select w.device_id into v_device from public.wallet_web_ids w
     where w.user_id = v_pass.user_id order by w.created_at desc, w.device_id limit 1;
    if v_device is null then
      v_device := 'w_' || replace(gen_random_uuid()::text, '-', '');
      insert into public.wallet_web_ids(device_id, user_id) values (v_device, v_pass.user_id);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'device', v_device, 'slug', v_slug, 'platform', v_pass.platform);
end $function$
;

-- 3. Slå ihop två kunder (v16 + Wallet) ----------------------------------------------------------
create or replace function public.merge_users(p_from uuid, p_to uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_cafe   uuid;
  v_want   int;
  v_now    int;
  v_last   uuid;
  v_moved  int := 0;
  v_n      int;
  v_before jsonb := '{}'::jsonb;
begin
  if p_from is null or p_to is null or p_from = p_to then
    return 0;
  end if;
  -- Kortens antal före sammanslagningen (per ställe där någon av dem har något)
  for v_cafe in select cafe_id from stamps where user_id in (p_from, p_to)
                union select cafe_id from redemptions where user_id in (p_from, p_to) loop
    v_n := public.stamps_since_last_redeem(p_from, v_cafe);
    v_moved := v_moved + v_n;
    v_before := v_before || jsonb_build_object(v_cafe::text, v_n + public.stamps_since_last_redeem(p_to, v_cafe));
  end loop;

  update redemptions set status = 'cancelled'
   where user_id = p_from and status = 'saved'
     and cafe_id in (select cafe_id from redemptions where user_id = p_to and status = 'saved');

  delete from wheel_spins f using wheel_spins t
   where f.user_id = p_from and t.user_id = p_to and f.spin_date = t.spin_date
     and (t.won or not f.won);
  delete from wheel_spins t using wheel_spins f
   where t.user_id = p_to and f.user_id = p_from and f.spin_date = t.spin_date;

  delete from stamp_bonuses f
   where f.user_id = p_from and f.used_at is null and f.expires_at > now()
     and exists (select 1 from stamp_bonuses t
                  where t.user_id = p_to and t.cafe_id = f.cafe_id and t.used_at is null and t.expires_at > now());

  -- Inbjudningar (v16): mellan de två telefonerna försvinner de (samma person); som ny
  -- kund behålls kontots om båda har en; som inbjudare följer alla med; kontots kod behålls.
  delete from invites where (inviter_id = p_from and friend_id = p_to) or (inviter_id = p_to and friend_id = p_from);
  delete from invites where friend_id = p_from and exists (select 1 from invites where friend_id = p_to);
  update invites set friend_id = p_to where friend_id = p_from;
  update invites set inviter_id = p_to where inviter_id = p_from;
  if not exists (select 1 from invite_codes where user_id = p_to) then
    update invite_codes set user_id = p_to where user_id = p_from;
  end if;

  update stamps set user_id = p_to where user_id = p_from;
  update redemptions set user_id = p_to where user_id = p_from;
  update wheel_spins set user_id = p_to where user_id = p_from;
  update stamp_bonuses set user_id = p_to where user_id = p_from;
  -- Wallet (v22): korten i Google och Apple Wallet och webbläsarens id följer med
  update wallet_passes set user_id = p_to where user_id = p_from;
  update wallet_web_ids set user_id = p_to where user_id = p_from;
  insert into wallet_web_ids(device_id, user_id)
    select u.device_id, p_to from users u where u.id = p_from and u.device_id ~ '^w_[a-f0-9]{32}$'
    on conflict (device_id) do update set user_id = excluded.user_id;
  delete from users where id = p_from;

  -- Inga stämplar får försvinna: justera överskottet på den senaste inlösen
  for v_cafe in select (key)::uuid from jsonb_each(v_before) loop
    v_want := (v_before->>v_cafe::text)::int;
    v_now := public.stamps_since_last_redeem(p_to, v_cafe);
    if v_want > v_now then
      select id into v_last from redemptions
        where user_id = p_to and cafe_id = v_cafe and status = 'redeemed'
        order by redeemed_at desc nulls last limit 1;
      if v_last is not null then
        update redemptions set carry_over = coalesce(carry_over, 0) + (v_want - v_now) where id = v_last;
      end if;
    end if;
  end loop;
  return v_moved;
end $function$
;

-- 4. Flytta till appen ---------------------------------------------------------------------------
-- Webben: skapar en kod som gäller i 30 minuter. Kunden trycker "Flytta till appen" och länken
-- tappass://flytta/<kod> öppnar appen.
create or replace function public.wallet_move_start(p_device text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_user  uuid;
  v_cards jsonb;
  v_code  text;
begin
  if coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  if public.wallet_device(p_device) <> p_device then
    return jsonb_build_object('ok', false, 'error', 'already');
  end if;
  select id into v_user from public.users where device_id = p_device;
  if v_user is null then
    return jsonb_build_object('ok', false, 'error', 'no_card');
  end if;
  v_cards := public.wallet_move_cards(p_device);
  if jsonb_array_length(v_cards) = 0 then
    return jsonb_build_object('ok', false, 'error', 'no_card');
  end if;
  -- Äldre koder gäller tills flytten är gjord (kunden kan växla mellan appen och webbläsaren), högst fem
  delete from public.wallet_moves where expires_at < now();
  delete from public.wallet_moves m where m.user_id = v_user and m.code_hash not in
    (select n.code_hash from public.wallet_moves n where n.user_id = v_user order by n.created_at desc, n.code_hash limit 4);
  v_code := replace(gen_random_uuid()::text, '-', '');
  insert into public.wallet_moves(code_hash, user_id, expires_at)
    values (encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), v_user, now() + interval '30 minutes');
  return jsonb_build_object('ok', true, 'code', v_code, 'cards', v_cards);
end $function$;

-- Korten i korthet: det kunden ser innan flytten
create or replace function public.wallet_move_cards(p_device text)
 returns jsonb language sql security definer set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', e.value->'cafe'->>'slug', 'name', e.value->'cafe'->>'name',
           'stamps', coalesce((e.value->>'stamps')::int, 0),
           'needed', (e.value->'cafe'->>'stamps_needed')::int,
           'pending', coalesce((e.value->>'pending')::boolean, false))
         order by e.value->'cafe'->>'name'), '[]'::jsonb)
    from jsonb_array_elements(public.load_wallet(p_device)) as e(value);
$function$;

-- Appen: utan p_confirm visas bara vad som flyttas. Med p_confirm slås kunderna ihop och koden
-- förbrukas. Kunden bekräftar alltid i appen, så att en länk någon annan skickat inte kan koppla
-- in en främmande webbläsare i tysthet.
create or replace function public.wallet_move_claim(p_device_id text, p_code text, p_confirm boolean default false)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_code  text := lower(btrim(coalesce(p_code, '')));
  v_hash  text;
  v_from  uuid;
  v_key   text;
  v_to    uuid;
  v_cards jsonb;
  v_moved int;
begin
  if coalesce(length(p_device_id), 0) < 8 or length(p_device_id) > 100
     or p_device_id ~ '^w_[a-f0-9]{32}$' or p_device_id like 'raderad\_%' then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  if v_code !~ '^[a-f0-9]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_code');
  end if;
  v_hash := encode(sha256(convert_to(v_code, 'UTF8')), 'hex');
  select m.user_id, u.device_id into v_from, v_key
    from public.wallet_moves m join public.users u on u.id = m.user_id
   where m.code_hash = v_hash and m.expires_at > now();
  if v_from is null then
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;
  if not coalesce(p_confirm, false) then
    return jsonb_build_object('ok', true, 'cards', public.wallet_move_cards(v_key));
  end if;

  -- Samma lås som stämplingen, alltid i samma ordning
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || least(v_key, p_device_id), 0));
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || greatest(v_key, p_device_id), 0));
  delete from public.wallet_moves where code_hash = v_hash;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;
  v_cards := public.wallet_move_cards(v_key);
  insert into public.users(device_id) values (p_device_id) on conflict (device_id) do nothing;
  select id into v_to from public.users where device_id = p_device_id;
  v_moved := public.merge_users(v_from, v_to);
  perform public.wallet_sync_user(v_to, null);
  return jsonb_build_object('ok', true, 'moved_stamps', v_moved, 'cards', v_cards);
end $function$;

-- 5. Wallet-kortet följer appen och panelen ------------------------------------------------------
insert into public.wallet_settings(name, value)
  values ('wallet_sync_url', 'https://yaizagzyjfxvbqpknlsj.supabase.co/functions/v1/wallet/sync')
  on conflict (name) do nothing;

-- Ett anrop per stämpelkort räcker: funktionen hämtar läget och uppdaterar kundens alla Wallet-kort
-- för det. Anropet skyddas av kortets egen nyckel. Tom wallet_sync_url stänger av.
create or replace function public.wallet_sync_user(p_user uuid, p_card uuid)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare
  v_url  text;
  v_done text;
  v_key  text;
  r      record;
begin
  if not exists (select 1 from public.wallet_passes w where w.user_id = p_user and (p_card is null or w.card_id = p_card)) then
    return;
  end if;
  select value into v_url from public.wallet_settings where name = 'wallet_sync_url';
  if coalesce(v_url, '') !~ '^https://' then
    return;
  end if;
  for r in select distinct on (w.card_id) w.card_id, w.serial, w.auth_token from public.wallet_passes w
            where w.user_id = p_user and (p_card is null or w.card_id = p_card)
            order by w.card_id, w.created_at loop
    v_key := p_user::text || r.card_id::text || ',';
    v_done := coalesce(current_setting('tappass.synced', true), '');
    if position(v_key in v_done) = 0 then
      perform set_config('tappass.synced', v_done || v_key, true);
      perform net.http_post(url := v_url, body := jsonb_build_object('serial', r.serial, 'k', r.auth_token),
                            headers := '{"content-type": "application/json"}'::jsonb, timeout_milliseconds := 10000);
    end if;
  end loop;
exception when others then
  null;   -- kortet rättas vid nästa stämpel eller när kunden öppnar det
end $function$;

create or replace function public.wallet_sync_row()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(current_setting('tappass.web', true), '') <> '1' then
    perform public.wallet_sync_user(new.user_id, new.cafe_id);
  end if;
  return null;
exception when others then
  return null;
end $function$;

drop trigger if exists stamps_wallet on public.stamps;
create trigger stamps_wallet after insert on public.stamps
  for each row execute function public.wallet_sync_row();
drop trigger if exists redemptions_wallet on public.redemptions;
create trigger redemptions_wallet after insert or update of status, redeem_code, tier_at, carry_over on public.redemptions
  for each row execute function public.wallet_sync_row();

-- 6. Behörigheter --------------------------------------------------------------------------------
revoke execute on function public.wallet_device(text) from public, anon, authenticated;
grant execute on function public.wallet_device(text) to service_role;
revoke execute on function public.wallet_card_state(text, uuid) from public, anon, authenticated;
grant execute on function public.wallet_card_state(text, uuid) to service_role;
revoke execute on function public.wallet_web_tap(text, text) from public, anon, authenticated;
grant execute on function public.wallet_web_tap(text, text) to service_role;
revoke execute on function public.wallet_web_card(text, text) from public, anon, authenticated;
grant execute on function public.wallet_web_card(text, text) to service_role;
revoke execute on function public.wallet_web_save(text, text, int) from public, anon, authenticated;
grant execute on function public.wallet_web_save(text, text, int) to service_role;
revoke execute on function public.wallet_web_cancel(text, text) from public, anon, authenticated;
grant execute on function public.wallet_web_cancel(text, text) to service_role;
revoke execute on function public.wallet_web_redeem(text, text, text, int) from public, anon, authenticated;
grant execute on function public.wallet_web_redeem(text, text, text, int) to service_role;
revoke execute on function public.wallet_pass_ensure(text, text, text) from public, anon, authenticated;
grant execute on function public.wallet_pass_ensure(text, text, text) to service_role;
revoke execute on function public.wallet_pass_bind(text, text) from public, anon, authenticated;
grant execute on function public.wallet_pass_bind(text, text) to service_role;
revoke execute on function public.wallet_move_start(text) from public, anon, authenticated;
grant execute on function public.wallet_move_start(text) to service_role;
revoke execute on function public.wallet_move_cards(text) from public, anon, authenticated;
grant execute on function public.wallet_move_cards(text) to service_role;
revoke execute on function public.wallet_sync_user(uuid, uuid) from public, anon, authenticated;
grant execute on function public.wallet_sync_user(uuid, uuid) to service_role;
revoke execute on function public.wallet_sync_row() from public, anon, authenticated;
revoke execute on function public.merge_users(uuid, uuid) from public, anon, authenticated;
-- Öppen för appen: skyddas av engångskoden
revoke execute on function public.wallet_move_claim(text, text, boolean) from public;
grant execute on function public.wallet_move_claim(text, text, boolean) to anon, authenticated;
