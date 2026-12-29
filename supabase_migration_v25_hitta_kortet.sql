-- v25: webbläsaren och kortet i Wallet hittar varandra igen.
--
-- tappass.se känner bara igen kunden på en kaka. Rensas den, byts webbläsaren eller avinstalleras
-- appen börjar webben om med ett nytt kort, fast kortet i Google eller Apple Wallet har kvar alla
-- stämplar. Länken "Öppna kortet" på Wallet-kortet kopplar webbläsaren till kortet igen (v20).
-- Nytt: har webbläsaren hunnit samla egna stämplar får kunden frågan om korten ska slås ihop.
-- Förut försvann de stämplarna i tysthet.
--
-- wallet_web_link – Edge Function "wallet" (/web/bind). Bara service_role.
--   p_merge null  → { ok: false, error: 'other_card', cards } om webbläsaren har egna stämplar
--   p_merge true  → korten slås ihop (merge_users) och Wallet-korten uppdateras
--   p_merge false → webbläsaren kopplas till Wallet-kortet, webbläsarens stämplar ligger kvar för sig
--
-- Kunden får alltid frågan, eftersom en länk kan komma från någon annan. Stämplar från samma dag hos
-- samma ställe räknas en gång (webbens dygnsgräns), så att ingen kan samla i flera webbläsare.
--
-- Skriver inte om någon annan funktion och ändrar inga data. Kräver v22. Filen går att köra igen.

-- 0. Vakt
do $vakt$
declare
  v text;
begin
  foreach v in array array['wallet_pass_bind', 'wallet_device', 'wallet_move_cards', 'wallet_sync_user', 'merge_users'] loop
    if not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = v) then
      raise exception 'v25: % saknas (kör v22 först)', v;
    end if;
  end loop;
end $vakt$;

create or replace function public.wallet_web_link(p_device text, p_serial text, p_auth text, p_merge boolean default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_bind     jsonb := public.wallet_pass_bind(p_serial, p_auth);   -- kontrollerar kortets nyckel
  v_from     uuid;   -- kunden som går upp i den andra (först: webbläsarens)
  v_from_key text;
  v_to       uuid;   -- kunden som blir kvar (först: Wallet-kortets)
  v_to_key   text;
  v_cards    jsonb;
begin
  -- Fel nyckel, ingen kaka eller redan rätt kort
  if not coalesce((v_bind->>'ok')::boolean, false)
     or coalesce(p_device, '') !~ '^w_[a-f0-9]{32}$' or p_device = v_bind->>'device' then
    return v_bind;
  end if;
  select w.user_id, u.device_id into v_to, v_to_key
    from public.wallet_passes w join public.users u on u.id = w.user_id
   where w.serial = lower(btrim(p_serial));
  v_from_key := public.wallet_device(p_device);
  select u.id into v_from from public.users u where u.device_id = v_from_key;
  if v_from is null then
    return v_bind;
  end if;
  if v_from = v_to then
    return v_bind || jsonb_build_object('device', p_device);
  end if;

  -- Webbläsaren hör till en annan kund. Har den stämplar eller en sparad belöning?
  select coalesce(jsonb_agg(c.value), '[]'::jsonb) into v_cards
    from jsonb_array_elements(public.wallet_move_cards(v_from_key)) as c(value)
   where (c.value->>'stamps')::int > 0 or (c.value->>'pending')::boolean;
  if jsonb_array_length(v_cards) = 0 or p_merge is false
     or (v_from_key !~ '^w_[a-f0-9]{32}$' and v_to_key !~ '^w_[a-f0-9]{32}$') then   -- två kunder i appen slås aldrig ihop här
    return v_bind;
  end if;
  if p_merge is null then
    return jsonb_build_object('ok', false, 'error', 'other_card', 'slug', v_bind->>'slug', 'cards', v_cards);
  end if;

  -- Samma lås som stämplingen, alltid i samma ordning
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || least(v_from_key, v_to_key), 0));
  perform pg_advisory_xact_lock(hashtextextended('tappass:tap:' || greatest(v_from_key, v_to_key), 0));
  if (select count(*) from public.users u where u.id in (v_from, v_to)) < 2 then
    return public.wallet_pass_bind(p_serial, p_auth);   -- någon annan hann före
  end if;
  -- Samlar webbläsarens kund i appen blir den kvar, annars Wallet-kortets kund
  if v_from_key !~ '^w_[a-f0-9]{32}$' then
    select v_to, v_from into v_from, v_to;
  end if;
  -- En sparad belöning är bara reserverad: den blir "klar" igen och kan lösas in på det gemensamma kortet
  update public.redemptions set status = 'cancelled' where user_id = v_from and status = 'saved';
  -- Samma dag hos samma ställe räknas en gång (stämplar som redan lösts in rörs inte)
  delete from public.stamps s
   where s.user_id = v_from and s.source in ('tap', 'quiet')
     and s.stamped_at > coalesce((select max(r.redeemed_at) from public.redemptions r
                                   where r.user_id = v_from and r.cafe_id = s.cafe_id and r.status = 'redeemed'), 'epoch'::timestamptz)
     and exists (select 1 from public.stamps t
                  where t.user_id = v_to and t.cafe_id = s.cafe_id and t.source = 'tap'
                    and (t.stamped_at at time zone 'Europe/Stockholm')::date = (s.stamped_at at time zone 'Europe/Stockholm')::date);
  perform public.merge_users(v_from, v_to);
  perform public.wallet_sync_user(v_to, null);
  return v_bind || jsonb_build_object('device', p_device, 'merged', true);
end $function$;

revoke execute on function public.wallet_web_link(text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.wallet_web_link(text, text, text, boolean) to service_role;
