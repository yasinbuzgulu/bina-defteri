import { isShareIntentPath, toSharedReceipt } from '../sharedFile';

describe('toSharedReceipt', () => {
  it('PDF ve görselleri kabul eder, yolu file:// yapar', () => {
    const r = toSharedReceipt({
      path: '/tmp/a.pdf',
      mimeType: 'application/pdf',
      fileName: 'a.pdf',
    });
    expect(r).toEqual({
      ok: true,
      receipt: { uri: 'file:///tmp/a.pdf', mimeType: 'application/pdf', name: 'a.pdf' },
    });
    const j = toSharedReceipt({
      path: 'file:///x/b.jpg',
      mimeType: 'image/jpg',
      fileName: 'b.jpg',
    });
    expect(j.ok && j.receipt).toEqual({
      uri: 'file:///x/b.jpg',
      mimeType: 'image/jpeg',
      name: 'b.jpg',
    });
  });
  it('desteklenmeyen tür ve büyük dosya reddedilir', () => {
    expect(
      toSharedReceipt({ path: '/a.mov', mimeType: 'video/quicktime', fileName: 'a.mov' }),
    ).toEqual({ ok: false, reason: 'unsupported' });
    expect(
      toSharedReceipt({ path: '/a.pdf', mimeType: 'application/pdf', fileName: 'a', size: 11e6 }),
    ).toEqual({ ok: false, reason: 'tooLarge' });
  });
  it('paylaşım bağlantısını tanır', () => {
    expect(
      isShareIntentPath('binadefteri://dataUrl=binadefteriShareKey#file', 'binadefteriShareKey'),
    ).toBe(true);
    expect(isShareIntentPath('/sakin/ana', 'binadefteriShareKey')).toBe(false);
  });
});
