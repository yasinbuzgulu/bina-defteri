-- TN-01: Tanıtım turu hesap başına bir kez; başka cihazda tekrar çıkmasın diye sunucuda tutulur.
alter table public.profiles add column gorulen_turlar text[] not null default '{}';

create or replace function public.mark_tour_seen(p_tur text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if p_tur not in ('yonetim', 'sakin') then raise exception 'gecersiz_tur' using errcode = '22023'; end if;
  update public.profiles
     set gorulen_turlar = array_append(gorulen_turlar, p_tur)
   where id = (select auth.uid()) and not (p_tur = any (gorulen_turlar));
end;
$$;
revoke all on function public.mark_tour_seen(text) from public, anon;
grant execute on function public.mark_tour_seen(text) to authenticated;
