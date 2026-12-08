-- GR-02: Hesap silme.
-- Kişisel bilgiler silinir; daire defterindeki kayıtlar "Silinmiş kullanıcı" adıyla kalır.
-- Başka aktif üyesi olan bir apartmanın yöneticisiyse önce devretmesi gerekir.
-- Demo hesap (Apple incelemesi) silinemez.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_occ uuid[];
  v_name constant text := 'Silinmiş kullanıcı';
begin
  if v_uid is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if exists (select 1 from auth.users u where u.id = v_uid and u.email = 'demo@binadefteri.app') then
    raise exception 'demo_hesap' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.memberships m
    where m.user_id = v_uid and m.aktif and m.rol = 'yonetici'
      and exists (select 1 from public.memberships o
                  where o.building_id = m.building_id and o.aktif and o.user_id <> v_uid)
  ) then
    raise exception 'yonetici_devretmeli' using errcode = '42501';
  end if;

  select coalesce(array_agg(id), '{}') into v_occ from public.occupancies where user_id = v_uid;

  update public.occupancies set ad = v_name, soyad = '' where id = any (v_occ);
  update public.payments set odeyen_ad = v_name where odeyen_occupancy_id = any (v_occ);
  update public.invites set ad = v_name, soyad = ''
   where kullanan = v_uid or occupancy_id = any (v_occ);
  update public.announcements set yazar_ad = v_name where yazar = v_uid;

  -- Denetim izindeki eski adlar da temizlenir (son güncellemelerin yazdığı satırlar dahil)
  update public.audit_log
     set onceki = case when onceki is null then null
                       else onceki || jsonb_build_object('ad', v_name, 'soyad', '') end,
         sonraki = case when sonraki is null then null
                        else sonraki || jsonb_build_object('ad', v_name, 'soyad', '') end
   where tablo = 'occupancies' and kayit_id = any (select unnest(v_occ)::text);
  update public.audit_log
     set onceki = case when onceki ? 'odeyen_ad' then onceki || jsonb_build_object('odeyen_ad', v_name) else onceki end,
         sonraki = case when sonraki ? 'odeyen_ad' then sonraki || jsonb_build_object('odeyen_ad', v_name) else sonraki end
   where tablo = 'payments'
     and (onceki ->> 'odeyen_occupancy_id' = any (select unnest(v_occ)::text)
          or sonraki ->> 'odeyen_occupancy_id' = any (select unnest(v_occ)::text));

  -- auth kullanıcısı silinir: profil, üyelikler, token'lar, okundu/gizleme kayıtları zincirle gider;
  -- defterdeki referanslar (kaydeden, user_id vb.) boşaltılır.
  delete from auth.users where id = v_uid;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Hesap silinirken zincirleme güncellemeler denetim izine yazılır; o anda profil artık yoktur.
-- kim yalnız profil varsa yazılır (aksi hâlde yabancı anahtar hatası).
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  v_old jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
begin
  insert into public.audit_log (building_id, kim, ne, tablo, kayit_id, onceki, sonraki)
  values (
    coalesce((v_new ->> 'building_id')::uuid, (v_old ->> 'building_id')::uuid),
    (select p.id from public.profiles p where p.id = auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id'),
    v_old,
    v_new
  );
  return coalesce(new, old);
end;
$$;
