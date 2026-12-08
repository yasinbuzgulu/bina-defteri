import { formatMoney, parseMoney, splitEvenly, sumKurus } from '../money';

describe('formatMoney', () => {
  it('kuruşu Türkçe biçimde gösterir', () => {
    expect(formatMoney(125000)).toBe('1.250,00 ₺');
    expect(formatMoney(0)).toBe('0,00 ₺');
    expect(formatMoney(5)).toBe('0,05 ₺');
    expect(formatMoney(99)).toBe('0,99 ₺');
    expect(formatMoney(123456789)).toBe('1.234.567,89 ₺');
  });
  it('negatif tutarları eksiyle gösterir', () => {
    expect(formatMoney(-2550)).toBe('-25,50 ₺');
  });
  it('kuruşsuz seçeneği', () => {
    expect(formatMoney(125000, { decimals: false })).toBe('1.250 ₺');
    expect(formatMoney(125050, { decimals: false })).toBe('1.250,50 ₺');
  });
  it('sembolsüz seçeneği', () => {
    expect(formatMoney(125000, { symbol: false })).toBe('1.250,00');
  });
  it('tam sayı olmayan girdiyi reddeder', () => {
    expect(() => formatMoney(1.5)).toThrow();
  });
});

describe('parseMoney', () => {
  it.each([
    ['1.250,00', 125000],
    ['1250', 125000],
    ['1250,5', 125050],
    ['1.250,55 ₺', 125055],
    ['0,05', 5],
    [' 750 ', 75000],
    ['12.345.678,9', 1234567890],
  ])('%s → %d', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });
  it('geçersiz girdide null döner', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('1,234')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('1.25')).toBeNull();
  });
});

describe('splitEvenly', () => {
  it('toplamı korur, kalan kuruşları ilk paylara dağıtır', () => {
    expect(splitEvenly(1000, 3)).toEqual([334, 333, 333]);
    expect(splitEvenly(100000, 12).reduce((a, b) => a + b, 0)).toBe(100000);
    expect(splitEvenly(0, 4)).toEqual([0, 0, 0, 0]);
  });
  it('geçersiz parça sayısında hata verir', () => {
    expect(() => splitEvenly(100, 0)).toThrow();
  });
});

describe('sumKurus', () => {
  it('toplar', () => {
    expect(sumKurus([100, 250, 5])).toBe(355);
    expect(sumKurus([])).toBe(0);
  });
});

describe('parseMoney taşma', () => {
  it('güvenli tam sayıyı aşan tutarı reddeder', () => {
    expect(parseMoney('99999999999999999')).toBeNull();
  });
});
