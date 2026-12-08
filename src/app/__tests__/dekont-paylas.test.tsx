import { useLocalSearchParams } from 'expo-router';
import { screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import SharedReceipt from '@/app/dekont-paylas';
import { tr } from '@/i18n/tr';
import { managerDb, residentDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

// Paylaşım menüsünden gelen dosya; her test kendi değerini atar.
let mockFiles: unknown[] | null = null;
const mockReset = jest.fn();
jest.mock('expo-share-intent', () => ({
  ShareIntentProvider: ({ children }: { children: unknown }) => children,
  useShareIntentContext: () => ({
    isReady: true,
    hasShareIntent: !!mockFiles,
    shareIntent: { files: mockFiles, text: null, webUrl: null, type: mockFiles ? 'file' : null },
    resetShareIntent: mockReset,
    error: null,
  }),
}));

/** Ödedim yerine yönlendirmeyi ve parametreleri gösteren yer tutucu. */
function IPaidProbe() {
  const p = useLocalSearchParams();
  return <Text>{`odedim:${p.dekontUri}|${p.dekontType}|${p.dekontAd}`}</Text>;
}

const routes = { 'dekont-paylas': SharedReceipt, odedim: IPaidProbe, index: () => null };

const pdf = (o = {}) => ({
  path: 'file:///share/dekont.pdf',
  fileName: 'dekont.pdf',
  mimeType: 'application/pdf',
  size: 120000,
  ...o,
});

beforeEach(() => {
  mockFiles = null;
  mockReset.mockClear();
});

describe('Dışarıdan paylaşılan dekont (DK-03)', () => {
  it('sakinde dosya seçili olarak Ödedim ekranını açar', async () => {
    mockFiles = [pdf()];
    await renderScreen('/dekont-paylas', routes, { db: residentDb() });
    expect(
      await screen.findByText('odedim:file:///share/dekont.pdf|application/pdf|dekont.pdf'),
    ).toBeTruthy();
    expect(mockReset).toHaveBeenCalled();
  });

  it('paylaşılan dosya yoksa söyler', async () => {
    await renderScreen('/dekont-paylas', routes, { db: residentDb() });
    expect(await screen.findByText(tr.shareIn.noFile)).toBeTruthy();
  });

  it('oturum yoksa önce giriş yapmasını ister', async () => {
    mockFiles = [pdf()];
    await renderScreen('/dekont-paylas', routes, { db: residentDb(), user: null });
    expect(await screen.findByText(tr.shareIn.signIn)).toBeTruthy();
    expect(screen.getByText(tr.shareIn.signInAction)).toBeTruthy();
  });

  it('desteklenmeyen dosya türünü reddeder', async () => {
    mockFiles = [pdf({ mimeType: 'application/zip', fileName: 'a.zip' })];
    await renderScreen('/dekont-paylas', routes, { db: residentDb() });
    expect(await screen.findByText(tr.shareIn.unsupported)).toBeTruthy();
  });

  it('10 MB üstü dosyayı reddeder', async () => {
    mockFiles = [pdf({ size: 11 * 1024 * 1024 })];
    await renderScreen('/dekont-paylas', routes, { db: residentDb() });
    expect(await screen.findByText(tr.receipt.tooLarge)).toBeTruthy();
  });

  it('dairesi olmayan yöneticiye ödemeyi nereden kaydedeceğini söyler', async () => {
    mockFiles = [pdf()];
    await renderScreen('/dekont-paylas', routes, { db: managerDb() });
    expect(await screen.findByText(tr.shareIn.noUnit)).toBeTruthy();
  });
});
