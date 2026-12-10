-- Yayınlayan okunma sayısını, sakin yeni duyuruyu ekranı yenilemeden görsün; teslimatı RLS süzer.
alter publication supabase_realtime add table public.announcements, public.announcement_reads;
