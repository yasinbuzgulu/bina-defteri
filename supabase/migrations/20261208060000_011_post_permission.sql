-- DY-04: Yönetim, apartmandaki bir sakine duyuru yetkisi verir / geri alır.
-- memberships tablosuna istemciden yazılmaz; yalnız bu RPC.
create or replace function public.set_post_permission(p_building uuid, p_user uuid, p_allow boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if not private.is_manager(p_building) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.memberships
     set duyuru_yetkisi = coalesce(p_allow, false)
   where building_id = p_building and user_id = p_user and aktif and rol = 'sakin';
  if not found then raise exception 'uye_bulunamadi' using errcode = '22023'; end if;
end;
$$;
revoke all on function public.set_post_permission(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_post_permission(uuid, uuid, boolean) to authenticated;
