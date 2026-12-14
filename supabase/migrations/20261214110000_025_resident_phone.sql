-- Uygulamasız sakinin telefonu; occupancies RLS'i gereği yalnız yönetim (ve kişinin kendisi) görür.
alter table public.occupancies add column telefon text check (char_length(telefon) <= 20);

drop function public.add_resident(uuid, text, text, public.occupancy_type, date);
create function public.add_resident(
  p_unit uuid, p_ad text, p_soyad text, p_tip public.occupancy_type,
  p_baslangic date default current_date, p_telefon text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
  v_id uuid;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);
  insert into public.occupancies (unit_id, building_id, ad, soyad, tip, baslangic, telefon)
  values (p_unit, v_building, btrim(p_ad), coalesce(btrim(p_soyad), ''), p_tip,
          coalesce(p_baslangic, current_date), nullif(btrim(p_telefon), ''))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.add_resident(uuid, text, text, public.occupancy_type, date, text) from public, anon;
grant execute on function public.add_resident(uuid, text, text, public.occupancy_type, date, text) to authenticated;
