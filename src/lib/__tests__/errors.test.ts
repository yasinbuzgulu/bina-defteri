import { tr } from '@/i18n/tr';

import { errorMessage } from '../errors';

describe('errorMessage', () => {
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

  it('bilinmeyen hata', () => expect(errorMessage(null)).toBe(tr.common.unknownError));
});
