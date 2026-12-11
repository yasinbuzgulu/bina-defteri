import { tr } from '@/i18n/tr';

import { errorMessage } from '../errors';

describe('errorMessage', () => {
  it('uygunsuz içerik filtresi (Apple 1.2) anlaşılır bir mesaj verir', () =>
    expect(errorMessage({ message: 'uygunsuz_icerik', code: '23514' })).toMatch(/uygunsuz/i));

  it('bilinen hata kodunu Türkçeye çevirir', () =>
    expect(errorMessage({ message: 'davet_bulunamadi' })).toBe(tr.errors.davet_bulunamadi));

  it('ağ hatası', () =>
    expect(errorMessage(new Error('TypeError: Network request failed'), true)).toBe(
      tr.errors.network,
    ));

  it('sunucu ayarı derlemeye girmemişse ağ hatası yerine bunu söyler (TestFlight 1. derleme)', () =>
    expect(errorMessage(new Error('TypeError: Network request failed'), false)).toBe(
      tr.errors.notConfigured,
    ));

  it('Supabase bekleme süresi hatası "bir şeyler ters gitti" yerine bekleme mesajı olur', () =>
    expect(
      errorMessage(
        Object.assign(
          new Error('For security purposes, you can only request this after 46 seconds.'),
          {
            status: 429,
          },
        ),
      ),
    ).toBe(tr.auth.tooMany));

  it('bilinmeyen hata', () => expect(errorMessage(null)).toBe(tr.common.unknownError));
});
