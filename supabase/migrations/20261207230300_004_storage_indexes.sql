-- 004: Storage bucket'ları ve politikaları + eksik FK indeksleri
-- Yol düzeni:
--   logos/<building_id>/<dosya>              herkese açık okuma, yönetim yazar
--   receipts/<building_id>/<unit_id>/<dosya> dekont: yönetim + o dairenin sakini
--   receipts/<building_id>/fis/<dosya>       gider fişi: yönetim yazar; kasa açıksa üyeler okur

create or replace function private.try_uuid(p text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function private.try_uuid(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('logos', 'logos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('receipts', 'receipts', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

-- logos
create policy logos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'logos'
    and private.is_manager(private.try_uuid((storage.foldername(name))[1]))
  );
create policy logos_update on storage.objects for update to authenticated
  using (
    bucket_id = 'logos'
    and private.is_manager(private.try_uuid((storage.foldername(name))[1]))
  );
create policy logos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'logos'
    and private.is_manager(private.try_uuid((storage.foldername(name))[1]))
  );

-- receipts
create policy receipts_select on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and (
      private.is_manager(private.try_uuid((storage.foldername(name))[1]))
      or private.occupies_unit(private.try_uuid((storage.foldername(name))[2]))
      or (
        (storage.foldername(name))[2] = 'fis'
        and private.is_member(private.try_uuid((storage.foldername(name))[1]))
        and exists (
          select 1 from public.buildings b
          where b.id = private.try_uuid((storage.foldername(name))[1]) and b.sakin_kasa_gorur
        )
      )
    )
  );
create policy receipts_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (
      private.is_manager(private.try_uuid((storage.foldername(name))[1]))
      or exists (
        select 1 from public.units u
        where u.id = private.try_uuid((storage.foldername(name))[2])
          and u.building_id = private.try_uuid((storage.foldername(name))[1])
          and private.occupies_unit(u.id)
      )
    )
  );

-- FK indeksleri (performance advisor)
create index if not exists announcements_yazar_idx on public.announcements (yazar);
create index if not exists buildings_olusturan_idx on public.buildings (olusturan);
create index if not exists charge_runs_olusturan_idx on public.charge_runs (olusturan);
create index if not exists charges_olusturan_idx on public.charges (olusturan);
create index if not exists expenses_kaydeden_idx on public.expenses (kaydeden);
create index if not exists invites_kullanan_idx on public.invites (kullanan);
create index if not exists invites_occupancy_idx on public.invites (occupancy_id);
create index if not exists invites_olusturan_idx on public.invites (olusturan);
create index if not exists payments_iptal_eden_idx on public.payments (iptal_eden);
create index if not exists payments_karar_veren_idx on public.payments (karar_veren);
create index if not exists payments_kaydeden_idx on public.payments (kaydeden);
create index if not exists payments_odeyen_occupancy_idx on public.payments (odeyen_occupancy_id);
