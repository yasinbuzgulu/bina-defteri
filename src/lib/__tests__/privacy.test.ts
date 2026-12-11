import { maskName } from '../privacy';

describe('maskName', () => {
  it('her kelimenin yalnız baş harfi kalır', () => expect(maskName('Ayşe Kaya')).toBe('A*** K***'));
  it('birden fazla kişi', () =>
    expect(maskName('Ayşe Kaya, Mehmet Ali Er')).toBe('A*** K***, M*** A*** E***'));
  it('boş ad boş kalır', () => expect(maskName('')).toBe(''));
});

