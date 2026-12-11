-- RL-01: Yardımcı yönetici atama ve yöneticilik devri. DV-05: Yeni sakin eskisinin yerine.

create or replace function private.close_occupancy(p_occupancy uuid, p_bitis date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_occ public.occupancies%rowtype;
begin
  update public.occupancies set bitis = p_bitis
  where id = p_occupancy and bitis is null
  returning * into v_occ;
  if v_occ.id is null then return; end if;
  update public.invites set iptal_at = now()
  where occupancy_id = p_occupancy and kullanildi_at is null and iptal_at is null;
  if v_occ.user_id is not null and not exists (
    select 1 from public.occupancies
    where building_id = v_occ.building_id and user_id = v_occ.user_id and bitis is null
  ) then
    update public.memberships set aktif = false, duyuru_yetkisi = false
    where building_id = v_occ.building_id and user_id = v_occ.user_id and rol = 'sakin';
  end if;
end;
$$;
revoke all on function private.close_occupancy(uuid, date) from public, anon, authenticated;

create or replace function public.move_out(p_occupancy uuid, p_bitis date default current_date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_occ public.occupancies%rowtype;
begin
  select * into v_occ from public.occupancies where id = p_occupancy for update;
  if v_occ.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_occ.building_id);
  if v_occ.bitis is not null then raise exception 'zaten_tasindi' using errcode = 'P0001'; end if;
  if p_bitis < v_occ.baslangic then raise exception 'gecersiz_tarih' using errcode = '22023'; end if;
  perform private.close_occupancy(p_occupancy, coalesce(p_bitis, current_date));
end;
$$;

create or replace function private.require_owner(p_building uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if not private.is_owner(p_building) then raise exception 'yetki_yok' using errcode = '42501'; end if;
end;
$$;
revoke all on function private.require_owner(uuid) from public, anon, authenticated;

-- Yardımcı olmaktan çıkan kişinin dairesi yoksa apartmanda işi kalmaz.
create or replace function public.set_member_role(p_building uuid, p_user uuid, p_rol public.member_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_owner(p_building);
  if p_rol = 'yonetici' or p_user = (select auth.uid()) then
    raise exception 'gecersiz_rol' using errcode = '22023';
  end if;
  update public.memberships set rol = p_rol, duyuru_yetkisi = false
  where building_id = p_building and user_id = p_user and aktif and rol <> 'yonetici';
  if not found then raise exception 'uye_bulunamadi' using errcode = '22023'; end if;
  if p_rol = 'sakin' and not exists (
    select 1 from public.occupancies
    where building_id = p_building and user_id = p_user and bitis is null
  ) then
    update public.memberships set aktif = false where building_id = p_building and user_id = p_user;
  end if;
end;
$$;

-- Devreden yardımcı olarak kalır; yeni yönetici isterse onu çıkarır.
create or replace function public.transfer_management(p_building uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
begin
  perform private.require_owner(p_building);
  if p_user = v_uid or not exists (
    select 1 from public.memberships where building_id = p_building and user_id = p_user and aktif
  ) then
    raise exception 'uye_bulunamadi' using errcode = '22023';
  end if;
  update public.memberships set rol = 'yardimci' where building_id = p_building and user_id = v_uid;
  update public.memberships set rol = 'yonetici', duyuru_yetkisi = false
  where building_id = p_building and user_id = p_user;
end;
$$;

revoke all on function public.set_member_role(uuid, uuid, public.member_role) from public, anon;
revoke all on function public.transfer_management(uuid, uuid) from public, anon;
grant execute on function public.set_member_role(uuid, uuid, public.member_role) to authenticated;
grant execute on function public.transfer_management(uuid, uuid) to authenticated;

alter table public.invites add column yerine uuid references public.occupancies (id) on delete set null;

drop function public.create_invite(uuid, text, text, public.occupancy_type, uuid);
create function public.create_invite(
  p_unit uuid, p_ad text default null, p_soyad text default null,
  p_tip public.occupancy_type default 'kiraci', p_occupancy uuid default null,
  p_yerine uuid default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
  v_code text;
  v_occ public.occupancies%rowtype;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);

  if p_yerine is not null and not exists (
    select 1 from public.occupancies where id = p_yerine and unit_id = p_unit and bitis is null
  ) then
    raise exception 'bulunamadi' using errcode = 'P0002';
  end if;

  if p_occupancy is not null then
    select * into v_occ from public.occupancies where id = p_occupancy and unit_id = p_unit;
    if v_occ.id is null or v_occ.bitis is not null then
      raise exception 'bulunamadi' using errcode = 'P0002';
    end if;
    if v_occ.user_id is not null then
      raise exception 'zaten_bagli' using errcode = 'P0001';
    end if;
    update public.invites set iptal_at = now()
    where occupancy_id = p_occupancy and kullanildi_at is null and iptal_at is null;
  elsif coalesce(btrim(p_ad), '') = '' then
    raise exception 'ad_gerekli' using errcode = '22023';
  end if;

  v_code := private.new_invite_code();
  insert into public.invites (kod, unit_id, building_id, occupancy_id, ad, soyad, tip, olusturan, yerine)
  values (
    v_code, p_unit, v_building, p_occupancy,
    coalesce(v_occ.ad, btrim(p_ad)), coalesce(v_occ.soyad, btrim(p_soyad), ''),
    coalesce(v_occ.tip, p_tip), (select auth.uid()), p_yerine
  );
  return v_code;
end;
$$;
revoke all on function public.create_invite(uuid, text, text, public.occupancy_type, uuid, uuid) from public, anon;
grant execute on function public.create_invite(uuid, text, text, public.occupancy_type, uuid, uuid) to authenticated;

create or replace function public.accept_invite(p_kod text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invites%rowtype;
  v_occ uuid;
begin
  if v_uid is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  select * into v_inv from public.invites where kod = upper(btrim(p_kod)) for update;
  if v_inv.kod is null then raise exception 'davet_bulunamadi' using errcode = 'P0002'; end if;
  if v_inv.iptal_at is not null then raise exception 'davet_iptal' using errcode = 'P0001'; end if;
  if v_inv.kullanildi_at is not null then raise exception 'davet_kullanildi' using errcode = 'P0001'; end if;
  if v_inv.son_gecerlilik < now() then raise exception 'davet_suresi_doldu' using errcode = 'P0001'; end if;

  if v_inv.yerine is not null and not exists (
    select 1 from public.occupancies where id = v_inv.yerine and user_id = v_uid
  ) then
    perform private.close_occupancy(v_inv.yerine, current_date);
  end if;

  if v_inv.occupancy_id is not null then
    update public.occupancies set user_id = v_uid
    where id = v_inv.occupancy_id and user_id is null and bitis is null
    returning id into v_occ;
    if v_occ is null then raise exception 'davet_gecersiz' using errcode = 'P0001'; end if;
  else
    if exists (select 1 from public.occupancies
               where unit_id = v_inv.unit_id and user_id = v_uid and bitis is null) then
      raise exception 'zaten_sakin' using errcode = 'P0001';
    end if;
    insert into public.occupancies (unit_id, building_id, user_id, ad, soyad, tip, baslangic)
    values (v_inv.unit_id, v_inv.building_id, v_uid, v_inv.ad, v_inv.soyad, v_inv.tip, current_date)
    returning id into v_occ;
  end if;

  insert into public.memberships (building_id, user_id, rol, aktif)
  values (v_inv.building_id, v_uid, 'sakin', true)
  on conflict (building_id, user_id) do update set aktif = true;

  update public.invites set kullanildi_at = now(), kullanan = v_uid, occupancy_id = v_occ
  where kod = v_inv.kod;

  return jsonb_build_object('building_id', v_inv.building_id, 'unit_id', v_inv.unit_id,
                            'occupancy_id', v_occ);
end;
$$;
