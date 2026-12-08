-- GD-02: Gelir-gider özeti. Yalnız toplamları döner (kimin ödediği/borçlu olduğu yok).
-- Yönetim her zaman; sakinler yalnız apartmanda sakin_kasa_gorur açıksa görür.
create or replace function public.cash_summary(p_building uuid, p_donem text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_start date;
  v_end date;
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  if not (
    private.is_manager(p_building)
    or (private.is_member(p_building)
        and exists (select 1 from public.buildings b where b.id = p_building and b.sakin_kasa_gorur))
  ) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
  if p_donem !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'gecersiz_donem' using errcode = '22023'; end if;
  v_start := to_date(p_donem || '-01', 'YYYY-MM-DD');
  v_end := (v_start + interval '1 month')::date;
  return jsonb_build_object(
    'donem', p_donem,
    'gelir', coalesce((select sum(tutar) from public.payments
                        where building_id = p_building and durum = 'onaylandi'
                          and tarih >= v_start and tarih < v_end), 0),
    'gider', coalesce((select sum(tutar) from public.expenses
                        where building_id = p_building and iptal_at is null
                          and tarih >= v_start and tarih < v_end), 0),
    'bakiye', coalesce((select sum(tutar) from public.payments
                         where building_id = p_building and durum = 'onaylandi' and tarih < v_end), 0)
            - coalesce((select sum(tutar) from public.expenses
                         where building_id = p_building and iptal_at is null and tarih < v_end), 0),
    'kategoriler', coalesce((
      select jsonb_agg(jsonb_build_object('kategori', kategori, 'tutar', t) order by t desc)
      from (select kategori, sum(tutar) t from public.expenses
            where building_id = p_building and iptal_at is null and tarih >= v_start and tarih < v_end
            group by kategori) k), '[]'::jsonb),
    'aidat_beklenen', coalesce((select sum(tutar) from public.charges
                                 where building_id = p_building and donem = p_donem
                                   and tip = 'aidat' and iptal_at is null), 0)
  );
end;
$$;
revoke all on function public.cash_summary(uuid, text) from public, anon;
grant execute on function public.cash_summary(uuid, text) to authenticated;
