-- 002: Erişim kuralları (RLS) ve yardımcı fonksiyonlar
-- Yardımcılar API'ye açık olmayan `private` şemasında durur; RLS içinden çağrılır.

grant usage on schema private to authenticated;

create or replace function private.is_member(p_building uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.building_id = p_building and m.user_id = (select auth.uid()) and m.aktif
  );
$$;

create or replace function private.is_manager(p_building uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.building_id = p_building and m.user_id = (select auth.uid()) and m.aktif
      and m.rol in ('yonetici', 'yardimci')
  );
$$;

create or replace function private.is_owner(p_building uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.building_id = p_building and m.user_id = (select auth.uid()) and m.aktif
      and m.rol = 'yonetici'
  );
$$;

create or replace function private.can_post(p_building uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.building_id = p_building and m.user_id = (select auth.uid()) and m.aktif
      and (m.rol in ('yonetici', 'yardimci') or m.duyuru_yetkisi)
  );
$$;

-- Kullanıcının bir dairede görebileceği dönem aralıkları.
-- Aktif ev sahibi: tüm dönemler. Diğerleri (kiracı, ayrılmış ev sahibi): oturduğu aralık.
-- Apartmana aktif üyeliği yoksa hiçbir şey dönmez.
create or replace function private.unit_visible_periods(p_unit uuid)
returns table (from_period text, to_period text)
language sql stable security definer set search_path = '' as $$
  select
    case when o.tip = 'ev_sahibi' and o.bitis is null then '0000-01'
         else to_char(o.baslangic, 'YYYY-MM') end,
    case when o.bitis is null then '9999-12' else to_char(o.bitis, 'YYYY-MM') end
  from public.occupancies o
  join public.memberships m
    on m.building_id = o.building_id and m.user_id = o.user_id and m.aktif
  where o.unit_id = p_unit and o.user_id = (select auth.uid());
$$;

create or replace function private.can_see_unit_period(p_unit uuid, p_donem text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.unit_visible_periods(p_unit) v
    where p_donem between v.from_period and v.to_period
  );
$$;

create or replace function private.occupies_unit(p_unit uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.unit_visible_periods(p_unit));
$$;

-- Profil görünürlüğü: kendisi; yöneticinin apartmanındaki üyeler; üyesi olduğu apartmanın yönetimi.
create or replace function private.can_see_profile(p_profile uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_profile = (select auth.uid()) or exists (
    select 1
    from public.memberships me
    join public.memberships other on other.building_id = me.building_id and other.aktif
    where me.user_id = (select auth.uid()) and me.aktif and other.user_id = p_profile
      and (me.rol in ('yonetici', 'yardimci') or other.rol in ('yonetici', 'yardimci'))
  );
$$;

create or replace function private.can_see_announcement(p_announcement uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.announcements a
    where a.id = p_announcement
      and private.is_member(a.building_id)
      and (
        private.is_manager(a.building_id)
        or a.yazar = (select auth.uid())
        or (
          a.kaldirildi_at is null
          and (
            a.hedef_unit_ids is null
            or exists (
              select 1 from public.occupancies o
              where o.user_id = (select auth.uid()) and o.bitis is null
                and o.unit_id = any (a.hedef_unit_ids)
            )
          )
        )
      )
  );
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- RLS'yi aç -------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.buildings enable row level security;
alter table public.memberships enable row level security;
alter table public.units enable row level security;
alter table public.occupancies enable row level security;
alter table public.invites enable row level security;
alter table public.charge_runs enable row level security;
alter table public.charges enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.expenses enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.audit_log enable row level security;

-- anon hiçbir tabloya erişmez
revoke all on all tables in schema public from anon;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (private.can_see_profile(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- buildings
create policy buildings_select on public.buildings for select to authenticated
  using (private.is_member(id));
create policy buildings_update on public.buildings for update to authenticated
  using (private.is_manager(id)) with check (private.is_manager(id));

-- memberships
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or private.is_manager(building_id));

-- units
create policy units_select on public.units for select to authenticated
  using (private.is_manager(building_id) or private.occupies_unit(id));
create policy units_update on public.units for update to authenticated
  using (private.is_manager(building_id)) with check (private.is_manager(building_id));

-- occupancies
create policy occupancies_select on public.occupancies for select to authenticated
  using (
    private.is_manager(building_id)
    or (user_id = (select auth.uid()) and private.is_member(building_id))
  );

-- invites
create policy invites_select on public.invites for select to authenticated
  using (private.is_manager(building_id));

-- charge_runs
create policy charge_runs_select on public.charge_runs for select to authenticated
  using (private.is_manager(building_id));

-- charges
create policy charges_select on public.charges for select to authenticated
  using (private.is_manager(building_id) or private.can_see_unit_period(unit_id, donem));

-- payments
create policy payments_select on public.payments for select to authenticated
  using (
    private.is_manager(building_id)
    or private.can_see_unit_period(unit_id, to_char(tarih, 'YYYY-MM'))
    or (kaydeden = (select auth.uid()) and private.is_member(building_id))
  );

-- payment_allocations: ödeme ve borç birlikte görünüyorsa
create policy payment_allocations_select on public.payment_allocations for select to authenticated
  using (
    exists (select 1 from public.payments p where p.id = payment_id)
    and exists (select 1 from public.charges c where c.id = charge_id)
  );

-- expenses
create policy expenses_select on public.expenses for select to authenticated
  using (
    private.is_manager(building_id)
    or (
      private.is_member(building_id)
      and exists (select 1 from public.buildings b where b.id = building_id and b.sakin_kasa_gorur)
    )
  );
create policy expenses_insert on public.expenses for insert to authenticated
  with check (private.is_manager(building_id) and kaydeden = (select auth.uid()));
create policy expenses_update on public.expenses for update to authenticated
  using (private.is_manager(building_id)) with check (private.is_manager(building_id));

-- announcements
create policy announcements_select on public.announcements for select to authenticated
  using (private.can_see_announcement(id));
create policy announcements_insert on public.announcements for insert to authenticated
  with check (private.can_post(building_id) and yazar = (select auth.uid()));
create policy announcements_update on public.announcements for update to authenticated
  using (private.is_manager(building_id) or yazar = (select auth.uid()))
  with check (private.is_manager(building_id) or yazar = (select auth.uid()));

-- announcement_reads
create policy announcement_reads_select on public.announcement_reads for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.announcements a
      where a.id = announcement_id and private.is_manager(a.building_id)
    )
  );
create policy announcement_reads_insert on public.announcement_reads for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_see_announcement(announcement_id));

-- reports
create policy reports_select on public.reports for select to authenticated
  using (reporter = (select auth.uid()) or private.is_manager(building_id));
create policy reports_insert on public.reports for insert to authenticated
  with check (
    reporter = (select auth.uid()) and private.is_member(building_id)
    and private.can_see_announcement(announcement_id)
  );

-- blocks
create policy blocks_select on public.blocks for select to authenticated
  using (blocker = (select auth.uid()));
create policy blocks_insert on public.blocks for insert to authenticated
  with check (blocker = (select auth.uid()));
create policy blocks_delete on public.blocks for delete to authenticated
  using (blocker = (select auth.uid()));

-- audit_log
create policy audit_log_select on public.audit_log for select to authenticated
  using (private.is_manager(building_id));

-- Tablo düzeyi yetkiler: istemci yalnız izin verilen işlemleri yapabilir
revoke insert, update, delete on all tables in schema public from authenticated;
grant select on all tables in schema public to authenticated;
grant update (ad, soyad, telefon, push_token, kvkk_onay_at) on public.profiles to authenticated;
grant update (ad, adres, logo_url, varsayilan_aidat, son_odeme_gunu, iban, iban_alici,
  sakin_kasa_gorur, hatirlatma_acik, otomatik_aidat) on public.buildings to authenticated;
grant update (ad, kat, aidat_tutari, sira) on public.units to authenticated;
grant insert on public.expenses to authenticated;
grant update (tutar, kategori, tarih, aciklama, fis_url, iptal_at) on public.expenses to authenticated;
grant insert on public.announcements to authenticated;
grant update (baslik, metin, foto_url, onemli, kaldirildi_at) on public.announcements to authenticated;
grant insert on public.announcement_reads to authenticated;
grant insert on public.reports to authenticated;
grant insert, delete on public.blocks to authenticated;
