-- v24: minsta ordervärde.
--
-- Butiken anger i panelen vad kunden minst ska handla för att få en stämpel, t.ex. 120 kr.
-- Det är butikens regel, inte en spärr: TapPass har ingen koppling till kassan, så stämpeln
-- fungerar som förut och personalen avgör. Kunden ser regeln i appen, i Apple Wallet och
-- Google Wallet och på tappass.se.
--
-- cafes.min_order_kr            – kronor, 1–10 000 (null = ingen regel, inget visas)
-- merchant_get/set_min_order    – panelen. I en kedja äger huvudkontot regeln, som belöningen
-- tag_public_info               – v18 + min_order_kr (sidan "Ta stämpeln" på tappass.se)
-- wallet_sync_cafe + trigger    – Wallet-korten uppdateras när butiken ändrar regeln
--
-- load_wallet och wallet_card_state skickar redan hela raden ur cafes, så appen, webbkortet och
-- Wallet får fältet utan att de skrivs om. tap_token är orörd.
--
-- Kräver v23. Körs via kopplingen; filen går att köra igen.

-- 0. Vakt
do $vakt$
declare
  r record;
  v text;
begin
  for r in select * from (values
      ('tag_public_info', array['236cd5ba', '364c9254']),
      ('load_wallet', array['174ba418']),
      ('wallet_sync_user', array['a4e074d4']),
      ('merchant_session_cafe', array['6b2cace0']),
      ('card_of', array['53f38883'])
    ) as t(namn, godkanda) loop
    select left(md5(p.prosrc), 8) into v from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.proname = r.namn;
    if v is null or not v = any(r.godkanda) then
      raise exception 'v24: % har oväntat innehåll (%)', r.namn, coalesce(v, 'saknas');
    end if;
  end loop;
end $vakt$;

-- 1. Kolumnen -------------------------------------------------------------------------------------
alter table public.cafes add column if not exists min_order_kr integer;
alter table public.cafes drop constraint if exists cafes_min_order_kr_check;
alter table public.cafes add constraint cafes_min_order_kr_check
  check (min_order_kr is null or min_order_kr between 1 and 10000);
comment on column public.cafes.min_order_kr is
  'v24: minsta ordervärde i kronor för en stämpel. Butikens regel som visas för kunden, ingen spärr.';

-- 2. Panelen --------------------------------------------------------------------------------------
create or replace function public.merchant_get_min_order(p_token text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare
  v_id   uuid := public.merchant_session_cafe(p_token);
  v_card cafes%rowtype;
begin
  if v_id is null then
    return jsonb_build_object('ok', false, 'error', 'bad_session');
  end if;
  select * into v_card from cafes where id = public.card_of(v_id);   -- kedjans regel, som belöningen
  return jsonb_build_object('ok', true, 'min_order_kr', v_card.min_order_kr)
    || case when v_card.id <> v_id then jsonb_build_object('managed_by_chain', true, 'chain_name', v_card.name)
            else '{}'::jsonb end;
end $function$;

-- p_kr: 0 eller null = ingen regel
create or replace function public.merchant_set_min_order(p_token text, p_kr integer)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare
  v_id uuid := public.merchant_session_cafe(p_token);
begin
  if v_id is null then
    return jsonb_build_object('ok', false, 'error', 'bad_session');
  end if;
  if public.card_of(v_id) <> v_id then
    return jsonb_build_object('ok', false, 'error', 'chain_managed');
  end if;
  if p_kr is not null and p_kr not between 0 and 10000 then
    return jsonb_build_object('ok', false, 'error', 'invalid_value', 'max', 10000);
  end if;
  update cafes set min_order_kr = nullif(p_kr, 0) where id = v_id;
  return public.merchant_get_min_order(p_token);
end $function$;

-- 3. Sidan "Ta stämpeln" (v18 + regeln, så att kunden ser den före stämpeln) --------------------
create or replace function public.tag_public_info(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_place cafes%rowtype;
  v_card  cafes%rowtype;
begin
  select c.* into v_place
    from tags t join cafes c on c.id = t.cafe_id
   where t.token = lower(coalesce(p_token, '')) and t.active = true and c.active = true;
  if v_place.id is null then
    return jsonb_build_object('ok', false);
  end if;
  select * into v_card from cafes where id = public.card_of(v_place.id) and active = true;
  if v_card.id is null then
    return jsonb_build_object('ok', false);
  end if;
  return jsonb_build_object('ok', true, 'name', v_place.name,
                            'reward_short', v_card.reward_short, 'stamps_needed', v_card.stamps_needed,
                            'min_order_kr', v_card.min_order_kr)   -- v24
    || case when v_card.id <> v_place.id then jsonb_build_object('chain', v_card.name) else '{}'::jsonb end;
end $function$;

-- 4. Wallet-korten följer butikens regel ----------------------------------------------------------
-- Högst 200 kunder per ändring (de som använt kortet senast). Övriga kort rättas vid nästa stämpel.
create or replace function public.wallet_sync_cafe()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare
  r record;
begin
  for r in select w.user_id from public.wallet_passes w where w.card_id = new.id
            group by w.user_id order by max(w.updated_at) desc, w.user_id limit 200 loop
    perform public.wallet_sync_user(r.user_id, new.id);
  end loop;
  return null;
exception when others then
  return null;   -- butikens inställning sparas ändå
end $function$;

drop trigger if exists cafes_wallet on public.cafes;
create trigger cafes_wallet after update of min_order_kr on public.cafes
  for each row when (old.min_order_kr is distinct from new.min_order_kr)
  execute function public.wallet_sync_cafe();

-- 5. Behörigheter ---------------------------------------------------------------------------------
revoke execute on function public.wallet_sync_cafe() from public, anon, authenticated;
revoke execute on function public.merchant_get_min_order(text) from public;
grant execute on function public.merchant_get_min_order(text) to anon, authenticated;
revoke execute on function public.merchant_set_min_order(text, integer) from public;
grant execute on function public.merchant_set_min_order(text, integer) to anon, authenticated;
grant execute on function public.tag_public_info(text) to anon, authenticated;
