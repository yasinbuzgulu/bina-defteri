import {
  addMonths,
  currentPeriod,
  formatPeriodList,
  formatDate,
  formatDateLong,
  formatPeriod,
  isValidPeriod,
  periodsBetween,
  toISODate,
} from '../date';

describe('dönem yardımcıları', () => {
  it('currentPeriod YYYY-MM döner', () => {
    expect(currentPeriod(new Date(2026, 11, 8))).toBe('2026-12');
    expect(currentPeriod(new Date(2027, 0, 1))).toBe('2027-01');
  });
  it('formatPeriod Türkçe ay adı yazar', () => {
    expect(formatPeriod('2027-01')).toBe('Ocak 2027');
    expect(formatPeriod('2026-12')).toBe('Aralık 2026');
    expect(formatPeriod('2026-08', { short: true })).toBe('Ağu 2026');
  });
  it('addMonths yıl sınırını geçer', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(addMonths('2026-03', -14)).toBe('2025-01');
  });
  it('isValidPeriod', () => {
    expect(isValidPeriod('2026-12')).toBe(true);
    expect(isValidPeriod('2026-13')).toBe(false);
    expect(isValidPeriod('26-12')).toBe(false);
  });
  it('periodsBetween iki ucu da içerir', () => {
    expect(periodsBetween('2026-11', '2027-02')).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
    expect(periodsBetween('2027-02', '2026-11')).toEqual([]);
  });
});

describe('tarih biçimleri', () => {
  it('formatDate kısa ay adı', () => {
    expect(formatDate('2026-12-08')).toBe('8 Ara 2026');
    expect(formatDate('2027-05-31')).toBe('31 May 2027');
  });
  it('formatDateLong', () => {
    expect(formatDateLong('2026-12-08')).toBe('8 Aralık 2026');
  });
  it('timestamp kabul eder (yerel gün)', () => {
    expect(formatDate(new Date(2026, 1, 3))).toBe('3 Şub 2026');
  });
  it('toISODate yerel güne göre', () => {
    expect(toISODate(new Date(2026, 0, 9))).toBe('2026-01-09');
  });
});

describe('formatPeriodList', () => {
  it('aynı yılı birleştirir, sıralar, yıl değişince ayırır', () => {
    expect(formatPeriodList(['2026-12', '2026-11'])).toBe('Kas, Ara 2026');
    expect(formatPeriodList(['2027-01', '2026-12'])).toBe('Ara 2026 · Oca 2027');
    expect(formatPeriodList([])).toBe('');
  });
});
