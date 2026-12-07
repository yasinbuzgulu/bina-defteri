-- 003: RPC fonksiyonları. Kritik yazmalar tek transaction içinde burada yapılır.
-- Hatalar makine kodu olarak döner (ör. 'yetki_yok'); istemci Türkçe metne çevirir.

-- Yardımcılar -----------------------------------------------------------
create or replace function private.require_manager(p_building uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not private.is_manager(p_building) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
end;
$$;

create or replace function private.new_invite_code()
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % length(v_alphabet)) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.invites where kod = v_code);
  end loop;
  return v_code;
end;
$$;

-- Bir dairenin ödemelerini en eski açık borçtan başlayarak yeniden dağıtır.
-- İptal, onay ya da yeni borç sonrası çağrılır; fazla ödeme yeni borca otomatik akar.
create or replace function private.reallocate_unit(p_unit uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  p record;
  c record;
  v_remaining bigint;
  v_amount bigint;
begin
  delete from public.payment_allocations pa
  using public.payments pay
  where pa.payment_id = pay.id and pay.unit_id = p_unit;

  for p in
    select id, tutar from public.payments
    where unit_id = p_unit and durum = 'onaylandi'
    order by tarih, created_at, id
  loop
    v_remaining := p.tutar;
    for c in
      select ch.id,
             ch.tutar - coalesce((select sum(a.tutar) from public.payment_allocations a
                                  where a.charge_id = ch.id), 0) as kalan
      from public.charges ch
      where ch.unit_id = p_unit and ch.iptal_at is null
      order by ch.son_odeme, ch.donem, ch.created_at, ch.id
    loop
      exit when v_remaining <= 0;
      continue when c.kalan <= 0;
      v_amount := least(v_remaining, c.kalan);
      insert into public.payment_allocations (payment_id, charge_id, tutar)
      values (p.id, c.id, v_amount);
      v_remaining := v_remaining - v_amount;
    end loop;
  end loop;
end;
$$;

-- Apartman ---------------------------------------------------------------
create or replace function public.create_building(
  p_ad text,
  p_adres text default null,
  p_varsayilan_aidat bigint default 0,
  p_son_odeme_gunu int default 10,
  p_iban text default null,
  p_logo_url text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  insert into public.buildings (ad, adres, varsayilan_aidat, son_odeme_gunu, iban, logo_url, olusturan)
  values (btrim(p_ad), nullif(btrim(p_adres), ''), coalesce(p_varsayilan_aidat, 0),
          coalesce(p_son_odeme_gunu, 10), nullif(replace(upper(p_iban), ' ', ''), ''),
          p_logo_url, v_uid)
  returning id into v_id;
  insert into public.memberships (building_id, user_id, rol) values (v_id, v_uid, 'yonetici');
  return v_id;
end;
$$;

-- Daireler ----------------------------------------------------------------
create or replace function public.add_units_bulk(
  p_building uuid, p_from int, p_to int, p_prefix text default ''
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  perform private.require_manager(p_building);
  if p_from < 0 or p_to < p_from or p_to - p_from > 499 then
    raise exception 'gecersiz_aralik' using errcode = '22023';
  end if;
  with ins as (
    insert into public.units (building_id, ad, sira)
    select p_building, coalesce(btrim(p_prefix), '') || n::text, n
    from generate_series(p_from, p_to) as n
    on conflict (building_id, ad) do nothing
    returning 1
  )
  select count(*) into v_count from ins;
  return v_count;
end;
$$;

create or replace function public.add_unit(
  p_building uuid, p_ad text, p_kat text default null, p_aidat bigint default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_sira int;
begin
  perform private.require_manager(p_building);
  select coalesce(max(sira), 0) + 1 into v_sira from public.units where building_id = p_building;
  insert into public.units (building_id, ad, kat, aidat_tutari, sira)
  values (p_building, btrim(p_ad), nullif(btrim(p_kat), ''), p_aidat, v_sira)
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'daire_adi_var' using errcode = '23505';
end;
$$;

-- Defteri boş olan daire silinebilir; kayıt varsa silinmez.
create or replace function public.delete_unit(p_unit uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);
  if exists (select 1 from public.charges where unit_id = p_unit)
     or exists (select 1 from public.payments where unit_id = p_unit)
     or exists (select 1 from public.occupancies where unit_id = p_unit) then
    raise exception 'daire_kayitli' using errcode = 'P0001';
  end if;
  delete from public.units where id = p_unit;
end;
$$;

-- Sakinler ve davetler ------------------------------------------------------
-- DV-04: Uygulamasız sakin
create or replace function public.add_resident(
  p_unit uuid, p_ad text, p_soyad text, p_tip public.occupancy_type,
  p_baslangic date default current_date
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
  v_id uuid;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);
  insert into public.occupancies (unit_id, building_id, ad, soyad, tip, baslangic)
  values (p_unit, v_building, btrim(p_ad), coalesce(btrim(p_soyad), ''), p_tip,
          coalesce(p_baslangic, current_date))
  returning id into v_id;
  return v_id;
end;
$$;

-- DV-01: Davet oluştur. p_occupancy verilirse uygulamasız sakinin hesabı bağlanır.
create or replace function public.create_invite(
  p_unit uuid, p_ad text default null, p_soyad text default null,
  p_tip public.occupancy_type default 'kiraci', p_occupancy uuid default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
  v_code text;
  v_occ public.occupancies%rowtype;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);

  if p_occupancy is not null then
    select * into v_occ from public.occupancies where id = p_occupancy and unit_id = p_unit;
    if v_occ.id is null or v_occ.bitis is not null then
      raise exception 'bulunamadi' using errcode = 'P0002';
    end if;
    if v_occ.user_id is not null then
      raise exception 'zaten_bagli' using errcode = 'P0001';
    end if;
    update public.invites set iptal_at = now()
    where occupancy_id = p_occupancy and kullanildi_at is null and iptal_at is null;
  elsif coalesce(btrim(p_ad), '') = '' then
    raise exception 'ad_gerekli' using errcode = '22023';
  end if;

  v_code := private.new_invite_code();
  insert into public.invites (kod, unit_id, building_id, occupancy_id, ad, soyad, tip, olusturan)
  values (
    v_code, p_unit, v_building, p_occupancy,
    coalesce(v_occ.ad, btrim(p_ad)), coalesce(v_occ.soyad, btrim(p_soyad), ''),
    coalesce(v_occ.tip, p_tip), (select auth.uid())
  );
  return v_code;
end;
$$;

create or replace function public.cancel_invite(p_kod text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
begin
  select building_id into v_building from public.invites where kod = upper(p_kod);
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);
  update public.invites set iptal_at = now()
  where kod = upper(p_kod) and kullanildi_at is null and iptal_at is null;
end;
$$;

-- Davet onay ekranı için özet (kişisel olmayan bilgiler)
create or replace function public.preview_invite(p_kod text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb;
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  select jsonb_build_object(
    'kod', i.kod,
    'apartman', b.ad,
    'adres', b.adres,
    'logo_url', b.logo_url,
    'daire', u.ad,
    'ad', i.ad,
    'soyad', i.soyad,
    'tip', i.tip,
    'durum', case
      when i.iptal_at is not null then 'iptal'
      when i.kullanildi_at is not null then 'kullanildi'
      when i.son_gecerlilik < now() then 'suresi_doldu'
      else 'gecerli' end
  ) into v
  from public.invites i
  join public.units u on u.id = i.unit_id
  join public.buildings b on b.id = i.building_id
  where i.kod = upper(btrim(p_kod));
  if v is null then raise exception 'davet_bulunamadi' using errcode = 'P0002'; end if;
  return v;
end;
$$;

-- DV-02: Davete katıl
create or replace function public.accept_invite(p_kod text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invites%rowtype;
  v_occ uuid;
begin
  if v_uid is null then raise exception 'giris_gerekli' using errcode = '42501'; end if;
  select * into v_inv from public.invites where kod = upper(btrim(p_kod)) for update;
  if v_inv.kod is null then raise exception 'davet_bulunamadi' using errcode = 'P0002'; end if;
  if v_inv.iptal_at is not null then raise exception 'davet_iptal' using errcode = 'P0001'; end if;
  if v_inv.kullanildi_at is not null then raise exception 'davet_kullanildi' using errcode = 'P0001'; end if;
  if v_inv.son_gecerlilik < now() then raise exception 'davet_suresi_doldu' using errcode = 'P0001'; end if;

  if v_inv.occupancy_id is not null then
    update public.occupancies set user_id = v_uid
    where id = v_inv.occupancy_id and user_id is null and bitis is null
    returning id into v_occ;
    if v_occ is null then raise exception 'davet_gecersiz' using errcode = 'P0001'; end if;
  else
    if exists (select 1 from public.occupancies
               where unit_id = v_inv.unit_id and user_id = v_uid and bitis is null) then
      raise exception 'zaten_sakin' using errcode = 'P0001';
    end if;
    insert into public.occupancies (unit_id, building_id, user_id, ad, soyad, tip, baslangic)
    values (v_inv.unit_id, v_inv.building_id, v_uid, v_inv.ad, v_inv.soyad, v_inv.tip, current_date)
    returning id into v_occ;
  end if;

  insert into public.memberships (building_id, user_id, rol, aktif)
  values (v_inv.building_id, v_uid, 'sakin', true)
  on conflict (building_id, user_id) do update set aktif = true;

  update public.invites set kullanildi_at = now(), kullanan = v_uid, occupancy_id = v_occ
  where kod = v_inv.kod;

  return jsonb_build_object('building_id', v_inv.building_id, 'unit_id', v_inv.unit_id,
                            'occupancy_id', v_occ);
end;
$$;

-- DV-03: Taşınma. Hiçbir borç/ödeme kaydı silinmez; yalnız oturum kapanır.
create or replace function public.move_out(p_occupancy uuid, p_bitis date default current_date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_occ public.occupancies%rowtype;
begin
  select * into v_occ from public.occupancies where id = p_occupancy for update;
  if v_occ.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_occ.building_id);
  if v_occ.bitis is not null then raise exception 'zaten_tasindi' using errcode = 'P0001'; end if;
  if p_bitis < v_occ.baslangic then raise exception 'gecersiz_tarih' using errcode = '22023'; end if;

  update public.occupancies set bitis = coalesce(p_bitis, current_date) where id = p_occupancy;
  update public.invites set iptal_at = now()
  where occupancy_id = p_occupancy and kullanildi_at is null and iptal_at is null;

  if v_occ.user_id is not null and not exists (
    select 1 from public.occupancies
    where building_id = v_occ.building_id and user_id = v_occ.user_id and bitis is null
  ) then
    update public.memberships set aktif = false, duyuru_yetkisi = false
    where building_id = v_occ.building_id and user_id = v_occ.user_id and rol = 'sakin';
  end if;
end;
$$;

-- Aidat ve borçlar --------------------------------------------------------
-- AD-01: Aylık aidat. Aynı dönem ikinci kez oluşturulamaz.
create or replace function public.create_monthly_charges(p_building uuid, p_donem text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_b public.buildings%rowtype;
  v_due date;
  v_count int;
  v_unit uuid;
begin
  perform private.require_manager(p_building);
  if p_donem !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'gecersiz_donem' using errcode = '22023';
  end if;
  select * into v_b from public.buildings where id = p_building;
  begin
    insert into public.charge_runs (building_id, donem, olusturan)
    values (p_building, p_donem, (select auth.uid()));
  exception when unique_violation then
    raise exception 'donem_var' using errcode = '23505';
  end;
  v_due := make_date(split_part(p_donem, '-', 1)::int, split_part(p_donem, '-', 2)::int,
                     v_b.son_odeme_gunu);
  with ins as (
    insert into public.charges (unit_id, building_id, donem, tip, tutar, aciklama, son_odeme, olusturan)
    select u.id, p_building, p_donem, 'aidat', coalesce(u.aidat_tutari, v_b.varsayilan_aidat),
           null, v_due, (select auth.uid())
    from public.units u
    where u.building_id = p_building and coalesce(u.aidat_tutari, v_b.varsayilan_aidat) > 0
    returning unit_id
  )
  select count(*) into v_count from ins;
  if v_count = 0 then raise exception 'aidat_tutari_yok' using errcode = 'P0001'; end if;
  for v_unit in select id from public.units where building_id = p_building loop
    perform private.reallocate_unit(v_unit);
  end loop;
  return v_count;
end;
$$;

-- AD-02: Ek borç. p_esit_bol true ise p_tutar toplamdır ve dairelere eşit bölünür;
-- değilse her daireye p_tutar yazılır. p_unit_ids boşsa tüm daireler.
create or replace function public.create_extra_charge(
  p_building uuid, p_aciklama text, p_tutar bigint, p_son_odeme date,
  p_unit_ids uuid[] default null, p_esit_bol boolean default false
) returns int language plpgsql security definer set search_path = '' as $$
declare
  v_units uuid[];
  v_n int;
  v_base bigint;
  v_rem bigint;
  i int;
begin
  perform private.require_manager(p_building);
  if coalesce(btrim(p_aciklama), '') = '' then raise exception 'aciklama_gerekli' using errcode = '22023'; end if;
  if p_tutar is null or p_tutar <= 0 then raise exception 'gecersiz_tutar' using errcode = '22023'; end if;
  select array_agg(id order by sira, ad) into v_units from public.units
  where building_id = p_building and (p_unit_ids is null or id = any (p_unit_ids));
  v_n := coalesce(array_length(v_units, 1), 0);
  if v_n = 0 then raise exception 'daire_secilmedi' using errcode = '22023'; end if;
  if p_esit_bol then
    v_base := p_tutar / v_n;
    v_rem := p_tutar - v_base * v_n;
  else
    v_base := p_tutar;
    v_rem := 0;
  end if;
  for i in 1..v_n loop
    if v_base + (case when i <= v_rem then 1 else 0 end) > 0 then
      insert into public.charges (unit_id, building_id, donem, tip, tutar, aciklama, son_odeme, olusturan)
      values (v_units[i], p_building, to_char(coalesce(p_son_odeme, current_date), 'YYYY-MM'), 'ek',
              v_base + (case when i <= v_rem then 1 else 0 end), btrim(p_aciklama),
              coalesce(p_son_odeme, current_date), (select auth.uid()));
      perform private.reallocate_unit(v_units[i]);
    end if;
  end loop;
  return v_n;
end;
$$;

create or replace function public.cancel_charge(p_charge uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_c public.charges%rowtype;
begin
  select * into v_c from public.charges where id = p_charge;
  if v_c.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_c.building_id);
  update public.charges set iptal_at = now() where id = p_charge and iptal_at is null;
  perform private.reallocate_unit(v_c.unit_id);
end;
$$;

-- Ödemeler ----------------------------------------------------------------
-- AD-03: Yöneticinin kaydettiği ödeme doğrudan onaylıdır.
create or replace function public.record_payment(
  p_unit uuid, p_tutar bigint, p_yontem public.payment_method,
  p_tarih date default current_date, p_odeyen_occupancy uuid default null,
  p_odeyen_ad text default null, p_not text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_building uuid;
  v_id uuid;
begin
  select building_id into v_building from public.units where id = p_unit;
  if v_building is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_building);
  if p_tutar is null or p_tutar <= 0 then raise exception 'gecersiz_tutar' using errcode = '22023'; end if;
  if p_odeyen_occupancy is not null and not exists (
    select 1 from public.occupancies where id = p_odeyen_occupancy and unit_id = p_unit
  ) then
    raise exception 'gecersiz_odeyen' using errcode = '22023';
  end if;
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, odeyen_occupancy_id,
                               odeyen_ad, kaydeden, durum, not_metni, karar_veren, karar_at)
  values (p_unit, v_building, p_tutar, p_yontem, coalesce(p_tarih, current_date),
          p_odeyen_occupancy, nullif(btrim(p_odeyen_ad), ''), (select auth.uid()), 'onaylandi',
          nullif(btrim(p_not), ''), (select auth.uid()), now())
  returning id into v_id;
  perform private.reallocate_unit(p_unit);
  return v_id;
end;
$$;

-- AD-04: Sakin "Ödedim" bildirir; yönetici onaylayana kadar borç kapanmaz.
create or replace function public.submit_payment(
  p_unit uuid, p_tutar bigint, p_tarih date default current_date,
  p_yontem public.payment_method default 'havale', p_dekont_url text default null,
  p_not text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_occ public.occupancies%rowtype;
  v_id uuid;
begin
  select o.* into v_occ from public.occupancies o
  join public.memberships m on m.building_id = o.building_id and m.user_id = o.user_id and m.aktif
  where o.unit_id = p_unit and o.user_id = v_uid and o.bitis is null
  limit 1;
  if v_occ.id is null and not exists (
    select 1 from public.units u where u.id = p_unit and private.is_manager(u.building_id)
  ) then
    raise exception 'yetki_yok' using errcode = '42501';
  end if;
  if p_tutar is null or p_tutar <= 0 then raise exception 'gecersiz_tutar' using errcode = '22023'; end if;
  insert into public.payments (unit_id, building_id, tutar, yontem, tarih, odeyen_occupancy_id,
                               kaydeden, durum, dekont_url, not_metni)
  select p_unit, u.building_id, p_tutar, coalesce(p_yontem, 'havale'), coalesce(p_tarih, current_date),
         v_occ.id, v_uid, 'onay_bekliyor', p_dekont_url, nullif(btrim(p_not), '')
  from public.units u where u.id = p_unit
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.approve_payment(p_payment uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_p public.payments%rowtype;
begin
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_p.building_id);
  if v_p.durum <> 'onay_bekliyor' then raise exception 'durum_uygun_degil' using errcode = 'P0001'; end if;
  update public.payments set durum = 'onaylandi', karar_veren = (select auth.uid()), karar_at = now()
  where id = p_payment;
  perform private.reallocate_unit(v_p.unit_id);
end;
$$;

create or replace function public.reject_payment(p_payment uuid, p_neden text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_p public.payments%rowtype;
begin
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_p.building_id);
  if v_p.durum <> 'onay_bekliyor' then raise exception 'durum_uygun_degil' using errcode = 'P0001'; end if;
  if coalesce(btrim(p_neden), '') = '' then raise exception 'neden_gerekli' using errcode = '22023'; end if;
  update public.payments
  set durum = 'reddedildi', ret_nedeni = btrim(p_neden), karar_veren = (select auth.uid()), karar_at = now()
  where id = p_payment;
end;
$$;

-- Hatalı ödeme silinmez; iptal işaretlenir ve kimin iptal ettiği tutulur.
create or replace function public.cancel_payment(p_payment uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_p public.payments%rowtype;
begin
  select * into v_p from public.payments where id = p_payment for update;
  if v_p.id is null then raise exception 'bulunamadi' using errcode = 'P0002'; end if;
  perform private.require_manager(v_p.building_id);
  if v_p.durum = 'iptal' then raise exception 'zaten_iptal' using errcode = 'P0001'; end if;
  update public.payments set durum = 'iptal', iptal_eden = (select auth.uid()), iptal_at = now()
  where id = p_payment;
  perform private.reallocate_unit(v_p.unit_id);
end;
$$;

-- Bakiye görünümleri (çağıranın RLS'i geçerli) ----------------------------
create or replace view public.charge_balances with (security_invoker = true) as
select c.id, c.unit_id, c.building_id, c.donem, c.tip, c.tutar, c.aciklama, c.son_odeme,
       c.iptal_at, c.created_at,
       coalesce(a.odenen, 0)::bigint as odenen,
       (c.tutar - coalesce(a.odenen, 0))::bigint as kalan
from public.charges c
left join (
  select charge_id, sum(tutar) as odenen from public.payment_allocations group by charge_id
) a on a.charge_id = c.id;

create or replace view public.unit_balances with (security_invoker = true) as
select u.id as unit_id, u.building_id,
       coalesce(ch.borc, 0)::bigint as borc,
       coalesce(ch.gecikmis, 0)::bigint as gecikmis,
       coalesce(ch.en_eski_son_odeme, null) as en_eski_son_odeme,
       greatest(coalesce(pay.odenen, 0) - coalesce(pay.dagitilan, 0), 0)::bigint as alacak
from public.units u
left join (
  select unit_id,
         sum(kalan) filter (where iptal_at is null) as borc,
         sum(kalan) filter (where iptal_at is null and son_odeme < current_date) as gecikmis,
         min(son_odeme) filter (where iptal_at is null and kalan > 0) as en_eski_son_odeme
  from public.charge_balances group by unit_id
) ch on ch.unit_id = u.id
left join (
  select p.unit_id, sum(p.tutar) as odenen,
         sum((select coalesce(sum(a.tutar), 0) from public.payment_allocations a
              where a.payment_id = p.id)) as dagitilan
  from public.payments p where p.durum = 'onaylandi' group by p.unit_id
) pay on pay.unit_id = u.id;

grant select on public.charge_balances, public.unit_balances to authenticated;

-- Yetkiler: RPC'ler yalnız giriş yapmış kullanıcıya açık ---------------------
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.create_building(text, text, bigint, int, text, text),
  public.add_units_bulk(uuid, int, int, text),
  public.add_unit(uuid, text, text, bigint),
  public.delete_unit(uuid),
  public.add_resident(uuid, text, text, public.occupancy_type, date),
  public.create_invite(uuid, text, text, public.occupancy_type, uuid),
  public.cancel_invite(text),
  public.preview_invite(text),
  public.accept_invite(text),
  public.move_out(uuid, date),
  public.create_monthly_charges(uuid, text),
  public.create_extra_charge(uuid, text, bigint, date, uuid[], boolean),
  public.cancel_charge(uuid),
  public.record_payment(uuid, bigint, public.payment_method, date, uuid, text, text),
  public.submit_payment(uuid, bigint, date, public.payment_method, text, text),
  public.approve_payment(uuid),
  public.reject_payment(uuid, text),
  public.cancel_payment(uuid)
to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
