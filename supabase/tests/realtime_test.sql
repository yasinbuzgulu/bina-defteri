-- Duyurular ve okunmalar canlı yayında. Başarı: 'TUM_TESTLER_GECTI'.
do $test$
declare v_n int;
begin
  select count(*) into v_n from pg_publication_tables
  where pubname = 'supabase_realtime' and schemaname = 'public'
    and tablename in ('announcements', 'announcement_reads');
  if v_n <> 2 then raise exception 'FAIL duyuru tabloları canlı yayında değil: %', v_n; end if;
  raise exception 'TUM_TESTLER_GECTI';
end
$test$;
