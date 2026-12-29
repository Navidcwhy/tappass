CREATE OR REPLACE FUNCTION public.account_link(p_device_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_acc   accounts%rowtype;
  v_dev   uuid;
  v_key   text;
  v_moved int := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_signed_in');
  end if;
  if coalesce(length(p_device_id), 0) < 8 or length(p_device_id) > 100 then
    return jsonb_build_object('ok', false, 'error', 'bad_device');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('tappass:account:' || v_uid::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || p_device_id, 0));

  select id into v_dev from users where device_id = p_device_id;
  select * into v_acc from accounts where auth_uid = v_uid;

  if v_dev is not null and exists (select 1 from accounts where user_id = v_dev and auth_uid <> v_uid) then
    return jsonb_build_object('ok', false, 'error', 'other_account');
  end if;

  if v_acc.auth_uid is null then
    -- Nytt konto: telefonens id blir kontonyckeln
    if v_dev is null then
      insert into users(device_id) values (p_device_id) returning id into v_dev;
    end if;
    insert into accounts(auth_uid, user_id) values (v_uid, v_dev);
    return jsonb_build_object('ok', true, 'device_id', p_device_id, 'created', true, 'merged', false, 'moved_stamps', 0);
  end if;

  select device_id into v_key from users where id = v_acc.user_id;
  if v_dev = v_acc.user_id then
    return jsonb_build_object('ok', true, 'device_id', v_key, 'created', false, 'merged', false, 'moved_stamps', 0, 'already', true);
  end if;
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || v_key, 0));
  if v_dev is not null then
    v_moved := public.merge_users(v_dev, v_acc.user_id);
  end if;
  update accounts set last_link_at = now() where auth_uid = v_uid;
  return jsonb_build_object('ok', true, 'device_id', v_key, 'created', false, 'merged', v_dev is not null, 'moved_stamps', v_moved);
end $function$
;
