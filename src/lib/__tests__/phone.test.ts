import { formatPhone } from '../phone';

describe('formatPhone', () => {
  it('0 ile başlayan 11 hane', () => expect(formatPhone('05550000000')).toBe('0555 000 00 00'));
  it('başında 0 olmayan 10 hane', () => expect(formatPhone('5321234567')).toBe('0532 123 45 67'));
  it('+90 ile', () => expect(formatPhone('+90 532 123 4567')).toBe('+90 532 123 45 67'));
  it('tanınmayan biçim aynen kalır', () => expect(formatPhone(' 12345 ')).toBe('12345'));
});
