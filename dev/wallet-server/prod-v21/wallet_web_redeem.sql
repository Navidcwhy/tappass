CREATE OR REPLACE FUNCTION public.wallet_web_redeem(p_device text, p_slug text, p_token text, p_tier integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
