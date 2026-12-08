-- RP-02: yönetici aylık rapor seçeneğini Ayarlar'dan açıp kapatabilsin (buildings sütun bazlı güncelleme yetkisi).
grant update (aylik_rapor_acik) on public.buildings to authenticated;
