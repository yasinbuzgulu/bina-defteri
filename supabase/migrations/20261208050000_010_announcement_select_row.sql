-- Düzeltme: announcements SELECT politikası satırı id ile yeniden okuyordu (can_see_announcement).
-- INSERT ... RETURNING'de yeni satır aynı ifadenin anlık görüntüsünde görünmediği için
-- yayınlayan kişi kendi duyurusunu geri alamıyor ve istek RLS hatasıyla düşüyordu.
-- Politika artık satırın kendi sütunlarıyla karar verir; mantık aynıdır.
create or replace function private.can_see_announcement_row(
  p_building uuid, p_yazar uuid, p_kaldirildi timestamptz, p_hedef uuid[]
)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_member(p_building)
    and (
      private.is_manager(p_building)
      or p_yazar = (select auth.uid())
      or (
        p_kaldirildi is null
        and (
          p_hedef is null
          or exists (
            select 1 from public.occupancies o
            where o.user_id = (select auth.uid()) and o.bitis is null
              and o.unit_id = any (p_hedef)
          )
        )
      )
    );
$$;
revoke all on function private.can_see_announcement_row(uuid, uuid, timestamptz, uuid[]) from public, anon;
grant execute on function private.can_see_announcement_row(uuid, uuid, timestamptz, uuid[]) to authenticated;

drop policy announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (private.can_see_announcement_row(building_id, yazar, kaldirildi_at, hedef_unit_ids));
