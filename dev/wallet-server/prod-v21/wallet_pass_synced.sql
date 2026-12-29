CREATE OR REPLACE FUNCTION public.wallet_pass_synced(p_serial text, p_state jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.wallet_passes set state = coalesce(p_state, '{}'::jsonb), updated_at = now()
   where serial = p_serial;
$function$
;
