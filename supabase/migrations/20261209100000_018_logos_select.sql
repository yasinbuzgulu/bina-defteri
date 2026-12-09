-- Storage API, silme ve upsert'te nesneyi önce SELECT ile okur; bu kural olmadan yönetici kendi logosunu silemiyordu.
create policy logos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'logos'
    and private.is_manager(private.try_uuid((storage.foldername(name))[1]))
  );
