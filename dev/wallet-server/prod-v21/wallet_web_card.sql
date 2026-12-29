CREATE OR REPLACE FUNCTION public.wallet_web_card(p_device text, p_slug text)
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
  return jsonb_build_object('ok', true, 'card_id', v_card) || public.wallet_card_state(p_device, v_card);
end $function$
;
