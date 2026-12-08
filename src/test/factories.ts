/**
 * Test verisi üreticileri. Her test, ihtiyaç duyduğu durumu açıkça kurar;
 * paylaşılan büyük fixture yerine küçük ve okunur senaryolar.
 */
import type { Db, FakeUser, Row } from './fakeBackend';

export const USER: FakeUser = { id: 'user-1', email: 'sakin@ornek.test' };
export const BUILDING_ID = 'bld-1';

export const building = (o: Row = {}): Row => ({
  id: BUILDING_ID,
  ad: 'Lale Apartmanı',
  adres: null,
  aylik_rapor_acik: true,
  created_at: '2026-01-01T00:00:00Z',
  hatirlatma_acik: true,
  iban: 'TR330006100519786457841326',
  iban_alici: 'Lale Apt. Yönetimi',
  is_demo: false,
  logo_url: null,
  olusturan: USER.id,
  otomatik_aidat: false,
  sakin_kasa_gorur: false,
  son_odeme_gunu: 10,
  varsayilan_aidat: 150000,
  ...o,
});

export const profile = (o: Row = {}): Row => ({
  id: USER.id,
  ad: 'Ayşe',
  soyad: 'Kaya',
  telefon: null,
  kvkk_onay_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
  push_token: null,
  ...o,
});

export const membership = (o: Row = {}): Row => ({
  id: `mem-${o.user_id ?? USER.id}`,
  building_id: BUILDING_ID,
  user_id: USER.id,
  rol: 'sakin',
  aktif: true,
  duyuru_yetkisi: false,
  created_at: '2026-01-01T00:00:00Z',
  ...o,
});

export const unit = (o: Row = {}): Row => ({
  id: 'unit-1',
  building_id: BUILDING_ID,
  ad: '3',
  kat: '1',
  sira: 3,
  aidat_tutari: null,
  created_at: '2026-01-01T00:00:00Z',
  ...o,
});

export const occupancy = (o: Row = {}): Row => ({
  id: 'occ-1',
  building_id: BUILDING_ID,
  unit_id: 'unit-1',
  user_id: USER.id,
  ad: 'Ayşe',
  soyad: 'Kaya',
  tip: 'kiraci',
  baslangic: '2026-01-01',
  bitis: null,
  created_at: '2026-01-01T00:00:00Z',
  ...o,
});

let chargeSeq = 0;
/** Aidat kalemi (charge_balances görünümü satırı). */
export const charge = (donem: string, o: Row = {}): Row => {
  const tutar = o.tutar ?? 150000;
  const odenen = o.odenen ?? 0;
  return {
    id: `chg-${++chargeSeq}`,
    building_id: BUILDING_ID,
    unit_id: 'unit-1',
    tip: 'aidat',
    donem,
    aciklama: null,
    son_odeme: `${donem}-10`,
    iptal_at: null,
    created_at: `${donem}-01T00:00:00Z`,
    tutar,
    odenen,
    kalan: tutar - odenen,
    ...o,
  };
};

let paySeq = 0;
export const payment = (o: Row = {}): Row => ({
  id: `pay-${++paySeq}`,
  building_id: BUILDING_ID,
  unit_id: 'unit-1',
  tutar: 150000,
  tarih: '2026-12-05',
  yontem: 'havale',
  durum: 'onaylandi',
  dekont_url: null,
  ilgili_donemler: null,
  kaydeden: USER.id,
  not_metni: null,
  odeyen_ad: null,
  odeyen_occupancy_id: 'occ-1',
  ret_nedeni: null,
  karar_at: null,
  karar_veren: null,
  iptal_at: null,
  iptal_eden: null,
  created_at: '2026-12-05T10:00:00Z',
  ...o,
});

const balanceOf = (charges: Row[]): Row => ({
  unit_id: 'unit-1',
  building_id: BUILDING_ID,
  borc: charges.reduce((s, c) => s + (c.iptal_at ? 0 : c.kalan), 0),
  alacak: 0,
  gecikmis: 0,
  en_eski_son_odeme: charges[0]?.son_odeme ?? null,
});

/** Tek dairede oturan sakin; verilen aidat kalemleri ve ödemelerle. */
export function residentDb(opts: { charges?: Row[]; payments?: Row[]; building?: Row } = {}): Db {
  const charges = opts.charges ?? [];
  return {
    profiles: [profile()],
    buildings: [building(opts.building)],
    memberships: [membership()],
    units: [unit()],
    occupancies: [occupancy()],
    charge_balances: charges,
    unit_balances: [balanceOf(charges.filter((c) => c.kalan > 0))],
    payments: opts.payments ?? [],
    announcements: [],
    blocks: [],
    expenses: [],
    charges: charges as any,
  };
}

/** Yönetici (dairesi yok) + verilen daireler/ödemeler. */
export function managerDb(opts: { units?: Row[]; payments?: Row[]; building?: Row } = {}): Db {
  return {
    profiles: [profile({ ad: 'Mehmet', soyad: 'Yılmaz' })],
    buildings: [building(opts.building)],
    memberships: [membership({ rol: 'yonetici' })],
    units: opts.units ?? [unit()],
    occupancies: [],
    charge_balances: [],
    unit_balances: [],
    payments: opts.payments ?? [],
    announcements: [],
    blocks: [],
    expenses: [],
  };
}
