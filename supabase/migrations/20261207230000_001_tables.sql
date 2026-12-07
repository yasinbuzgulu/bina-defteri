-- 001: Bina Defteri tabloları
-- Para tutarları kuruş cinsinden bigint. Dönemler 'YYYY-MM' metni.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

-- Türler ---------------------------------------------------------------
create type public.member_role as enum ('yonetici', 'yardimci', 'sakin');
create type public.occupancy_type as enum ('ev_sahibi', 'kiraci');
create type public.charge_type as enum ('aidat', 'ek');
create type public.payment_method as enum ('nakit', 'havale');
create type public.payment_status as enum ('onay_bekliyor', 'onaylandi', 'reddedildi', 'iptal');
create type public.expense_category as enum
  ('temizlik', 'elektrik', 'su', 'asansor', 'bahce', 'tamirat', 'diger');

-- Profiller ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  ad text not null default '' check (char_length(ad) <= 60),
  soyad text not null default '' check (char_length(soyad) <= 60),
  telefon text check (char_length(telefon) <= 20),
  push_token text,
  kvkk_onay_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Apartmanlar ----------------------------------------------------------
create table public.buildings (
  id uuid primary key default gen_random_uuid(),
  ad text not null check (char_length(btrim(ad)) between 1 and 80),
  adres text check (char_length(adres) <= 240),
  logo_url text,
  varsayilan_aidat bigint not null default 0 check (varsayilan_aidat >= 0),
  son_odeme_gunu smallint not null default 10 check (son_odeme_gunu between 1 and 28),
  iban text check (iban is null or iban ~ '^TR[0-9]{24}$'),
  iban_alici text check (char_length(iban_alici) <= 80),
  sakin_kasa_gorur boolean not null default true,
  hatirlatma_acik boolean not null default true,
  otomatik_aidat boolean not null default false,
  is_demo boolean not null default false,
  olusturan uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rol public.member_role not null default 'sakin',
  duyuru_yetkisi boolean not null default false,
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  unique (building_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id) where aktif;
-- Her apartmanın tek bir sahibi-yöneticisi olur
create unique index memberships_one_owner on public.memberships (building_id)
  where rol = 'yonetici' and aktif;

-- Daireler -------------------------------------------------------------
create table public.units (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  ad text not null check (char_length(btrim(ad)) between 1 and 20),
  kat text check (char_length(kat) <= 20),
  aidat_tutari bigint check (aidat_tutari is null or aidat_tutari >= 0),
  sira integer not null default 0,
  created_at timestamptz not null default now(),
  unique (building_id, ad)
);
create index units_building_idx on public.units (building_id, sira);

-- Oturumlar (kişi ↔ daire, tarihli) ------------------------------------
create table public.occupancies (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  ad text not null check (char_length(btrim(ad)) between 1 and 60),
  soyad text not null default '' check (char_length(soyad) <= 60),
  tip public.occupancy_type not null,
  baslangic date not null default current_date,
  bitis date,
  created_at timestamptz not null default now(),
  check (bitis is null or bitis >= baslangic)
);
create index occupancies_unit_idx on public.occupancies (unit_id);
create index occupancies_user_idx on public.occupancies (user_id) where user_id is not null;
create index occupancies_building_idx on public.occupancies (building_id);

-- Davetler -------------------------------------------------------------
create table public.invites (
  kod text primary key check (kod ~ '^[A-HJ-NP-Z2-9]{8}$'),
  unit_id uuid not null references public.units (id) on delete cascade,
  building_id uuid not null references public.buildings (id) on delete cascade,
  occupancy_id uuid references public.occupancies (id) on delete cascade,
  ad text not null,
  soyad text not null default '',
  tip public.occupancy_type not null,
  olusturan uuid references public.profiles (id) on delete set null,
  son_gecerlilik timestamptz not null default now() + interval '14 days',
  kullanildi_at timestamptz,
  kullanan uuid references public.profiles (id) on delete set null,
  iptal_at timestamptz,
  created_at timestamptz not null default now()
);
create index invites_unit_idx on public.invites (unit_id);
create index invites_building_idx on public.invites (building_id);

-- Borçlar --------------------------------------------------------------
create table public.charge_runs (
  building_id uuid not null references public.buildings (id) on delete cascade,
  donem text not null check (donem ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  olusturan uuid references public.profiles (id) on delete set null,
  otomatik boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (building_id, donem)
);

create table public.charges (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  building_id uuid not null references public.buildings (id) on delete cascade,
  donem text not null check (donem ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  tip public.charge_type not null,
  tutar bigint not null check (tutar > 0),
  aciklama text check (char_length(aciklama) <= 200),
  son_odeme date not null,
  olusturan uuid references public.profiles (id) on delete set null,
  iptal_at timestamptz,
  created_at timestamptz not null default now()
);
create index charges_unit_idx on public.charges (unit_id, son_odeme);
create index charges_building_idx on public.charges (building_id, donem);
create unique index charges_one_aidat_per_period on public.charges (unit_id, donem)
  where tip = 'aidat' and iptal_at is null;

-- Ödemeler -------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  building_id uuid not null references public.buildings (id) on delete cascade,
  tutar bigint not null check (tutar > 0),
  yontem public.payment_method not null,
  tarih date not null default current_date,
  odeyen_occupancy_id uuid references public.occupancies (id) on delete set null,
  odeyen_ad text check (char_length(odeyen_ad) <= 120),
  kaydeden uuid references public.profiles (id) on delete set null,
  durum public.payment_status not null,
  dekont_url text,
  not_metni text check (char_length(not_metni) <= 200),
  ret_nedeni text check (char_length(ret_nedeni) <= 200),
  karar_veren uuid references public.profiles (id) on delete set null,
  karar_at timestamptz,
  iptal_eden uuid references public.profiles (id) on delete set null,
  iptal_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_unit_idx on public.payments (unit_id, tarih);
create index payments_building_idx on public.payments (building_id, durum);

create table public.payment_allocations (
  payment_id uuid not null references public.payments (id) on delete cascade,
  charge_id uuid not null references public.charges (id) on delete cascade,
  tutar bigint not null check (tutar > 0),
  primary key (payment_id, charge_id)
);
create index payment_allocations_charge_idx on public.payment_allocations (charge_id);

-- Giderler -------------------------------------------------------------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  tutar bigint not null check (tutar > 0),
  kategori public.expense_category not null,
  tarih date not null default current_date,
  aciklama text check (char_length(aciklama) <= 200),
  fis_url text,
  kaydeden uuid references public.profiles (id) on delete set null,
  iptal_at timestamptz,
  created_at timestamptz not null default now()
);
create index expenses_building_idx on public.expenses (building_id, tarih);

-- Duyurular ------------------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  yazar uuid references public.profiles (id) on delete set null,
  yazar_ad text not null default '',
  baslik text not null check (char_length(btrim(baslik)) between 1 and 120),
  metin text not null default '' check (char_length(metin) <= 4000),
  foto_url text,
  onemli boolean not null default false,
  hedef_unit_ids uuid[],  -- null = tüm apartman
  kaldirildi_at timestamptz,
  created_at timestamptz not null default now()
);
create index announcements_building_idx on public.announcements (building_id, created_at desc);

create table public.announcement_reads (
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  okundu_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);
create index announcement_reads_user_idx on public.announcement_reads (user_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  reporter uuid not null references public.profiles (id) on delete cascade,
  neden text check (char_length(neden) <= 500),
  created_at timestamptz not null default now(),
  unique (announcement_id, reporter)
);
create index reports_building_idx on public.reports (building_id);
create index reports_reporter_idx on public.reports (reporter);

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index blocks_blocked_idx on public.blocks (blocked);

-- Denetim izi ----------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  building_id uuid references public.buildings (id) on delete cascade,
  kim uuid references public.profiles (id) on delete set null,
  ne text not null,
  tablo text not null,
  kayit_id text,
  onceki jsonb,
  sonraki jsonb,
  zaman timestamptz not null default now()
);
create index audit_log_building_idx on public.audit_log (building_id, zaman desc);
create index audit_log_kim_idx on public.audit_log (kim);

-- Yeni kullanıcıya profil ----------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- Para tablolarında denetim izi ----------------------------------------
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  v_old jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
begin
  insert into public.audit_log (building_id, kim, ne, tablo, kayit_id, onceki, sonraki)
  values (
    coalesce((v_new ->> 'building_id')::uuid, (v_old ->> 'building_id')::uuid),
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id'),
    v_old,
    v_new
  );
  return coalesce(new, old);
end;
$$;

create trigger charges_audit after insert or update or delete on public.charges
  for each row execute function private.audit_row();
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function private.audit_row();
create trigger expenses_audit after insert or update or delete on public.expenses
  for each row execute function private.audit_row();
create trigger occupancies_audit after insert or update or delete on public.occupancies
  for each row execute function private.audit_row();
