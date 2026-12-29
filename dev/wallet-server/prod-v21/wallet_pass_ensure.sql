CREATE OR REPLACE FUNCTION public.wallet_pass_ensure(p_device text, p_slug text, p_platform text)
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
end $function$
;
