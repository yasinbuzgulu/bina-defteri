import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import History from '@/app/sakin/gecmis/index';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { charge, payment, residentDb, USER } from '@/test/factories';
import { renderScreen } from '@/test/render';

// Seçilecek dosya; her test kendi değerini atar.
let mockPicked: unknown = { canceled: true, assets: null };
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: () => Promise.resolve(mockPicked),
}));

const routes = { 'sakin/gecmis/index': History, index: () => null };
const paymentRow = () => screen.findByText(`Ödeme · ${tr.units.paymentMethod.havale}`);

describe('Sakin geçmişi — dekont (DB-02, DK-01)', () => {
  it('dekontlu onaylı ödeme: görüntüle/paylaş var, değiştir yok; sorumluluk notu gösterilir', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({
        charges: [charge('2026-12', { odenen: 150000 })],
        payments: [payment({ dekont_url: 'bld-1/unit-1/1.jpg' })],
      }),
    });
    await fireEvent.press(await paymentRow());
    expect(dialogs.lastSheet()).toMatchObject({
      options: [tr.receipt.view, tr.receipt.share, tr.common.cancel],
      message: tr.receipt.disclaimerResident,
    });
  });

  it('dekontsuz onaylı ödemeye dokunmak bir şey açmaz', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({ payments: [payment()] }),
    });
    await fireEvent.press(await paymentRow());
    expect(dialogs.sheet).not.toHaveBeenCalled();
  });

  it('başkasının kaydettiği bekleyen ödemeye dekont eklenemez', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({ payments: [payment({ durum: 'onay_bekliyor', kaydeden: 'yonetici-1' })] }),
    });
    await fireEvent.press(await paymentRow());
    expect(dialogs.sheet).not.toHaveBeenCalled();
  });

  it('kendi bekleyen ödemesine dosyadan dekont ekler: yükler ve update_payment_receipt çağırır', async () => {
    mockPicked = {
      canceled: false,
      assets: [
        { uri: 'file:///tmp/d.pdf', mimeType: 'application/pdf', name: 'd.pdf', size: 1000 },
      ],
    };
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({
        payments: [payment({ id: 'pay-b', durum: 'onay_bekliyor', kaydeden: USER.id })],
      }),
      rpc: { update_payment_receipt: () => null },
    });
    await fireEvent.press(await paymentRow());
    expect(dialogs.lastSheet().options).toEqual([tr.receipt.add, tr.common.cancel]);
    await dialogs.chooseSheet(tr.receipt.add);
    await dialogs.chooseSheet(tr.receipt.pickFile);
    await waitFor(() => expect(backend.rpcCalls('update_payment_receipt')).toHaveLength(1));
    const [args] = backend.rpcCalls('update_payment_receipt');
    expect(args.p_payment).toBe('pay-b');
    expect(args.p_dekont_url).toMatch(/^bld-1\/unit-1\/\d+\.pdf$/);
    expect(backend.uploads).toContain(args.p_dekont_url);
    expect(await screen.findByText(tr.receipt.replaced)).toBeTruthy();
  });

  it('10 MB üstü dosya yüklenmez, uyarı verilir', async () => {
    mockPicked = {
      canceled: false,
      assets: [
        {
          uri: 'file:///b.pdf',
          mimeType: 'application/pdf',
          name: 'b.pdf',
          size: 11 * 1024 * 1024,
        },
      ],
    };
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({ payments: [payment({ durum: 'onay_bekliyor', kaydeden: USER.id })] }),
    });
    await fireEvent.press(await paymentRow());
    await dialogs.chooseSheet(tr.receipt.add);
    await dialogs.chooseSheet(tr.receipt.pickFile);
    expect(await screen.findByText(tr.receipt.tooLarge)).toBeTruthy();
    expect(backend.rpcCalls('update_payment_receipt')).toHaveLength(0);
  });

  it('ödemenin hangi aylar için yapıldığını gösterir', async () => {
    await renderScreen('/sakin/gecmis', routes, {
      db: residentDb({ payments: [payment({ ilgili_donemler: ['2026-11'] })] }),
    });
    expect(await screen.findByText(/Aylar: Kas 2026/)).toBeTruthy();
  });
});
