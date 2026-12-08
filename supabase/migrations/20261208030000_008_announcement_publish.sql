-- DY-01: Duyuru yayınlama.
-- 1) yazar_ad istemciden alınmaz; profilden doldurulur (sahte isimle duyuru engellenir).
-- 2) hedef daireler aynı apartmana ait olmalı; boş dizi "tüm apartman" (null) sayılır.
-- 3) "Önemli" işaretini yalnız yönetim koyabilir (duyuru yetkili sakin koyamaz).
-- 4) Duyuru fotoğrafları için özel bucket: yükleme duyuru yetkisi olanlara, okuma apartman üyelerine.

create or replace function private.announcement_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select btrim(coalesce(p.ad, '') || ' ' || coalesce(p.soyad, ''))
    into new.yazar_ad
  from public.profiles p where p.id = new.yazar;
  new.yazar_ad := coalesce(new.yazar_ad, '');
  if new.hedef_unit_ids is not null and cardinality(new.hedef_unit_ids) = 0 then
    new.hedef_unit_ids := null;
  end if;
  if new.hedef_unit_ids is not null and exists (
    select 1 from unnest(new.hedef_unit_ids) as t(uid)
    where not exists (
      select 1 from public.units u where u.id = t.uid and u.building_id = new.building_id
    )
  ) then
    raise exception 'gecersiz_hedef' using errcode = '22023';
  end if;
  if new.onemli and not private.is_manager(new.building_id) then
    new.onemli := false;
  end if;
  if new.foto_url is not null
     and split_part(new.foto_url, '/', 1) <> new.building_id::text then
    raise exception 'gecersiz_foto' using errcode = '22023';
  end if;
  new.kaldirildi_at := null;
  new.created_at := now();
  return new;
end;
$$;

create trigger announcements_before_insert before insert on public.announcements
  for each row execute function private.announcement_before_insert();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('announcements', 'announcements', false, 8388608,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy announcement_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'announcements'
    and private.is_member(private.try_uuid((storage.foldername(name))[1]))
  );
create policy announcement_photos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'announcements'
    and private.can_post(private.try_uuid((storage.foldername(name))[1]))
  );
create policy announcement_photos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'announcements'
    and private.is_manager(private.try_uuid((storage.foldername(name))[1]))
  );
