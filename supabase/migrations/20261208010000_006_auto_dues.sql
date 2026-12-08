-- AD-01: "Her ayın 1'inde aidatı otomatik oluştur".
-- pg_cron her gün 03:05 UTC'de (İstanbul 06:05) çalışır; ayın 1–3. günlerinde, otomatik_aidat açık
-- ve o dönemin aidatı henüz oluşturulmamış apartmanlara aidat yazar. Kaçırılan gün telafi edilir,
-- ama ay ortasında anahtar açılınca o ayın aidatı sürpriz şekilde yazılmaz.

create extension if not exists pg_cron with schema pg_catalog;

create or replace function private.create_monthly_charges_internal(p_building uuid, p_donem text, p_otomatik boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_b public.buildings%rowtype;
  v_due date;
  v_count int;
  v_unit uuid;
begin
  select * into v_b from public.buildings where id = p_building;
  if v_b.id is null then return 0; end if;
  insert into public.charge_runs (building_id, donem, olusturan, otomatik)
  values (p_building, p_donem, null, p_otomatik)
  on conflict do nothing;
  if not found then return 0; end if;
  v_due := make_date(split_part(p_donem, '-', 1)::int, split_part(p_donem, '-', 2)::int, v_b.son_odeme_gunu);
  with ins as (
    insert into public.charges (unit_id, building_id, donem, tip, tutar, aciklama, son_odeme, olusturan)
    select u.id, p_building, p_donem, 'aidat', coalesce(u.aidat_tutari, v_b.varsayilan_aidat), null, v_due, null
    from public.units u
    where u.building_id = p_building and coalesce(u.aidat_tutari, v_b.varsayilan_aidat) > 0
    on conflict do nothing
    returning unit_id
  )
  select count(*) into v_count from ins;
  for v_unit in select id from public.units where building_id = p_building loop
    perform private.reallocate_unit(v_unit);
  end loop;
  return v_count;
end;
$$;
revoke all on function private.create_monthly_charges_internal(uuid, text, boolean) from public, anon, authenticated;

create or replace function private.run_auto_monthly_charges()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_donem text := to_char(v_today, 'YYYY-MM');
  v_total int := 0;
  v_b uuid;
begin
  if extract(day from v_today) > 3 then return 0; end if;
  for v_b in
    select b.id from public.buildings b
    where b.otomatik_aidat and not b.is_demo
      and not exists (select 1 from public.charge_runs r where r.building_id = b.id and r.donem = v_donem)
  loop
    v_total := v_total + private.create_monthly_charges_internal(v_b, v_donem, true);
  end loop;
  return v_total;
end;
$$;
revoke all on function private.run_auto_monthly_charges() from public, anon, authenticated;

select cron.schedule('bina-defteri-otomatik-aidat', '5 3 * * *', $$select private.run_auto_monthly_charges()$$);
