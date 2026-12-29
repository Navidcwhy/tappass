CREATE OR REPLACE FUNCTION public.wallet_pass_bind(p_serial text, p_auth text)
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
  if v_device is null or v_slug is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'device', v_device, 'slug', v_slug, 'platform', v_pass.platform);
end $function$
;
