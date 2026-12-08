-- DK-01 / DK-02: dekont yönetimi ve "hangi aylar için" bilgisi.
-- Dekontlar doğrulanmaz; uygulama yalnız saklar, gösterir ve (onaydan önce) değiştirmeye izin verir.

create or replace function private.valid_periods(p text[])
returns boolean language sql immutable set search_path = '' as $$
  select p is null or (
    cardinality(p) between 1 and 24
    and array_to_string(p, ',') ~ '^[0-9]{4}-(0[1-9]|1[0-2])(,[0-9]{4}-(0[1-9]|1[0-2]))*$'
  );
$$;

alter table public.payments
  add column if not exists ilgili_donemler text[]
  constraint payments_ilgili_donemler_check check (private.valid_periods(ilgili_donemler));

comment on column public.payments.ilgili_donemler is
  'Sakinin "bu ödeme şu aylar için" seçimi (bilgi amaçlı; dağıtım en eski borçtan yapılır).';

-- Dekont yolu yalnız o dairenin klasörü olabilir: <building_id>/<unit_id>/<dosya>
create or replace function private.receipt_path_ok(p_path text, p_building uuid, p_unit uuid)
returns boolean language sql immutable set search_path = '' as $$
  select p_path is null
      or (p_path like p_building::text || '/' || p_unit::text || '/%' and p_path !~ '\.\.');
$$;

drop function if exists public.submit_payment(uuid, bigint, date, public.payment_method, text, text);

create or replace function public.submit_payment(
  p_unit uuid, p_tutar bigint, p_tarih date default current_date,
  p_yontem public.payment_method default 'havale', p_dekont_url text default null,
  p_not text default null, p_donemler text[] default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_occ public.occupancies%rowtype;
  v_building uuid;
  v_id uuid;
begin
  select o.* into v_occ from public.occupancies o
  join public.memberships m on m.building_id = o.building_id and m.user_id = o.user_id and m.aktif
  where o.unit_id = p_unit and o.user_id = v_uid and o.bitis is null
  limit 1;
  select u.building_id into v_building from public.units u where u.id = p_unit;
  if v_occ.id is null and not coalesce(private.is_manager(v_building), false) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
  if p_tutar is null or p_tutar <= 0 then raise exception 'gecersiz_tutar' using errcode = '22023'; end if;
  if not private.receipt_path_ok(p_dekont_url, v_building, p_unit) then
    raise exception 'gecersiz_dekont' using errcode = '22023';
  end if;
  if not private.valid_periods(p_donemler) then
    raise exception 'gecersiz_donem' using errcode = '22023';
  end if;
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, odeyen_occupancy_id,
                               kaydeden, durum, dekont_url, not_metni, ilgili_donemler)
  values (p_unit, v_building, p_tutar, coalesce(p_yontem, 'havale'), coalesce(p_tarih, current_date),
          v_occ.id, v_uid, 'onay_bekliyor', p_dekont_url, nullif(btrim(p_not), ''),
          (select array_agg(distinct d order by d) from unnest(p_donemler) d))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.submit_payment(uuid, bigint, date, public.payment_method, text, text, text[]) from public, anon;
grant execute on function public.submit_payment(uuid, bigint, date, public.payment_method, text, text, text[]) to authenticated;

-- DK-01: onay bekleyen bildirimin dekontunu ekle/değiştir (bildiren kişi ya da yönetim).
create or replace function public.update_payment_receipt(p_payment uuid, p_dekont_url text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_p public.payments%rowtype;
begin
  if v_uid is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  if v_p.kaydeden is distinct from v_uid and not private.is_manager(v_p.building_id) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
  if v_p.durum <> 'onay_bekliyor' then raise exception 'durum_uygun_degil' using errcode = 'P0001'; end if;
  if p_dekont_url is null or not private.receipt_path_ok(p_dekont_url, v_p.building_id, v_p.unit_id) then
    raise exception 'gecersiz_dekont' using errcode = '22023';
  end if;
  update public.payments set dekont_url = p_dekont_url where id = p_payment;
end;
$$;
revoke all on function public.update_payment_receipt(uuid, text) from public, anon;
grant execute on function public.update_payment_receipt(uuid, text) to authenticated;
