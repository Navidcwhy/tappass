CREATE OR REPLACE FUNCTION public.wallet_web_save(p_device text, p_slug text, p_tier integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
