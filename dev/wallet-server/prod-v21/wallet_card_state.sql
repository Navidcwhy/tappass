CREATE OR REPLACE FUNCTION public.wallet_card_state(p_device text, p_card uuid)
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
                            order by w.platform), '[]'::jsonb)
    into v_passes from public.wallet_passes w where w.user_id = v_user and w.card_id = p_card;
  return jsonb_build_object('card', v_card, 'code', v_code, 'passes', v_passes);
end $function$
;
