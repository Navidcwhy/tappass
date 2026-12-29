CREATE OR REPLACE FUNCTION public.wallet_web_tap(p_device text, p_token text)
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
end $function$
;
