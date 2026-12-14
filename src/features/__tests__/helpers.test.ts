import { formatIban, isValidTrIban, normalizeIban } from '@/features/building/api';
import { INVITE_CODE_RE, normalizeInviteCode } from '@/features/invites/api';
import {
  buildLedger,
  formatFloor,
  isInviteOpen,
  unitStatus,
  type UnitRow,
} from '@/features/units/api';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const unit = (over: Partial<UnitRow> = {}): UnitRow => ({
  id: 'u1',
  ad: '1',
  aidat_tutari: null,
  building_id: 'b1',
  created_at: '2026-01-01',
  kat: null,
  sira: 1,
  occupancies: [
    {
      id: 'o1',
      ad: 'A',
      soyad: 'B',
      tip: 'ev_sahibi',
      user_id: null,
      baslangic: '2026-01-01',
      bitis: null,
      unit_id: 'u1',
      telefon: null,
    },
  ],
  invites: [],
  balance: {
    unit_id: 'u1',
    building_id: 'b1',
    borc: 0,
    gecikmis: 0,
    alacak: 0,
    en_eski_son_odeme: null,
  },
  ...over,
});

describe('unitStatus', () => {
  it('gecikmiş borç her şeyden önce gelir', () => {
    expect(
      unitStatus(unit({ balance: { ...unit().balance!, borc: 300000, gecikmis: 150000 } })),
    ).toBe('gecikti');
  });
  it('vadesi gelmemiş borç bekliyor', () => {
    expect(unitStatus(unit({ balance: { ...unit().balance!, borc: 150000 } }))).toBe('bekliyor');
  });
  it('sakini olmayan ve borcu olmayan daire boş', () => {
    expect(unitStatus(unit({ occupancies: [] }))).toBe('bos');
  });
  it('eski sakin boş sayılır', () => {
    const o = { ...unit().occupancies[0], bitis: '2026-05-01' };
    expect(unitStatus(unit({ occupancies: [o] }))).toBe('bos');
  });
  it('fazla ödeme alacaklı', () => {
    expect(unitStatus(unit({ balance: { ...unit().balance!, alacak: 5000 } }))).toBe('alacakli');
  });
  it('borçsuz dolu daire ödendi', () => {
    expect(unitStatus(unit())).toBe('odendi');
  });
});

describe('davet kodu', () => {
  it('boşluk/tire temizler, büyük harfe çevirir', () => {
    expect(normalizeInviteCode('abcd-2345')).toBe('ABCD2345');
    expect(normalizeInviteCode(' ab cd 23 45 ')).toBe('ABCD2345');
  });
  it('karışan karakterler (I, O, 0, 1) geçersiz', () => {
    expect(INVITE_CODE_RE.test('ABCD2345')).toBe(true);
    expect(INVITE_CODE_RE.test('ABCD1O45')).toBe(false);
  });
  it('açık davet: iptal/kullanılmış/süresi dolmuş değil', () => {
    const base = {
      kod: 'ABCD2345',
      ad: '',
      soyad: '',
      tip: 'kiraci' as const,
      iptal_at: null,
      kullanildi_at: null,
      son_gecerlilik: '2026-12-20T00:00:00Z',
      occupancy_id: null,
      created_at: '2026-12-06T00:00:00Z',
    };
    const now = new Date('2026-12-08T00:00:00Z');
    expect(isInviteOpen(base, now)).toBe(true);
    expect(isInviteOpen({ ...base, iptal_at: '2026-12-07' }, now)).toBe(false);
    expect(isInviteOpen({ ...base, kullanildi_at: '2026-12-07' }, now)).toBe(false);
    expect(isInviteOpen(base, new Date('2026-12-21T00:00:00Z'))).toBe(false);
  });
});

describe('IBAN', () => {
  it('TR + 24 rakam geçerli', () => {
    expect(isValidTrIban('TR33 0006 1005 1978 6457 8413 26')).toBe(true);
    expect(isValidTrIban('tr330006100519786457841326')).toBe(true);
    expect(isValidTrIban('TR33 0006')).toBe(false);
    expect(isValidTrIban('DE330006100519786457841326')).toBe(false);
  });
  it('4lü gruplar', () => {
    expect(formatIban('TR330006100519786457841326')).toBe('TR33 0006 1005 1978 6457 8413 26');
    expect(normalizeIban('TR33 0006 ')).toBe('TR330006');
  });
});

describe('formatFloor', () => {
  it('sayıya "kat" ekler, metni olduğu gibi bırakır', () => {
    expect(formatFloor('2')).toBe('2. kat');
    expect(formatFloor('Zemin')).toBe('Zemin');
    expect(formatFloor('1. kat')).toBe('1. kat');
    expect(formatFloor('  ')).toBeNull();
  });
});

describe('buildLedger', () => {
  it('borç ve ödemeleri yeniden eskiye sıralar', () => {
    const l = buildLedger({
      charges: [
        { id: 'c1', son_odeme: '2026-11-10' } as never,
        { id: 'c2', son_odeme: '2026-12-10' } as never,
      ],
      payments: [{ id: 'p1', tarih: '2026-12-01' } as never],
    });
    expect(l.map((e) => e.id)).toEqual(['c2', 'p1', 'c1']);
  });
});
