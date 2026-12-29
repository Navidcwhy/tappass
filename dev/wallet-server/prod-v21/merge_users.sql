CREATE OR REPLACE FUNCTION public.merge_users(p_from uuid, p_to uuid)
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
