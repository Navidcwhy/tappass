CREATE OR REPLACE FUNCTION public.account_delete()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_uid  uuid := auth.uid();
  v_user uuid;
  v_key  text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_signed_in');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('tappass:account:' || v_uid::text, 0));
  select a.user_id, u.device_id into v_user, v_key from accounts a join users u on u.id = a.user_id where a.auth_uid = v_uid;
  if v_user is not null then
    perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || v_key, 0));
    update redemptions set status = 'cancelled' where user_id = v_user and status = 'saved';
    delete from stamp_bonuses where user_id = v_user and used_at is null;
    update users set device_id = 'raderad_' || replace(gen_random_uuid()::text, '-', '') where id = v_user;
    delete from accounts where auth_uid = v_uid;
  end if;
  delete from auth.users where id = v_uid;
  return jsonb_build_object('ok', true, 'deleted', v_user is not null);
end $function$
;
