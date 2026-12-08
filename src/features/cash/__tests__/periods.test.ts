import { openPeriods, selectedTotal } from '../periods';
import { receiptFileName, receiptMime } from '../receiptFile';

jest.mock('expo-file-system', () => ({ File: class {}, Paths: {} }));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-web-browser', () => ({}));
jest.mock('../api', () => ({ receiptUrl: jest.fn() }));

describe('openPeriods', () => {
  it('aynı aydaki kalemleri toplar, ödenmişleri atlar, sıralar', () => {
    const r = openPeriods([
      { donem: '2026-12', son_odeme: '2026-12-10', kalan: 100000 },
      { donem: '2026-11', son_odeme: '2026-11-10', kalan: 50000 },
      { donem: '2026-12', son_odeme: '2026-12-20', kalan: 2550 },
      { donem: '2026-10', son_odeme: '2026-10-10', kalan: 0 },
    ]);
    expect(r).toEqual([
      { donem: '2026-11', kalan: 50000 },
      { donem: '2026-12', kalan: 102550 },
    ]);
  });
  it('dönemi olmayan ek borç son ödeme ayına düşer', () => {
    expect(openPeriods([{ donem: null, son_odeme: '2027-01-05', kalan: 700 }])).toEqual([
      { donem: '2027-01', kalan: 700 },
    ]);
  });
  it('seçili ayların toplamı tam sayı kuruş', () => {
    const p = openPeriods([
      { donem: '2026-11', son_odeme: null, kalan: 33333 },
      { donem: '2026-12', son_odeme: null, kalan: 33334 },
    ]);
    expect(selectedTotal(p, ['2026-11', '2026-12'])).toBe(66667);
    expect(selectedTotal(p, [])).toBe(0);
  });
});

describe('dekont dosyası', () => {
  it('uzantıdan tür ve dosya adı', () => {
    expect(receiptMime('a/b/1.pdf').mimeType).toBe('application/pdf');
    expect(receiptMime('a/b/1.PNG').mimeType).toBe('image/png');
    expect(receiptMime('a/b/1').ext).toBe('jpg');
    expect(receiptFileName('a/b/1.pdf', '2026-12-05')).toBe('dekont-2026-12-05.pdf');
  });
});
