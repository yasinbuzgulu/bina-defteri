import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import EditPayment from '@/app/odeme-duzelt';
import UnitDetail from '@/app/yonetici/daireler/[id]';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { managerDb, payment } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = {
  'dekont-incele': () => null,
  'odeme-duzelt': EditPayment,
  'yonetici/daireler/[id]': UnitDetail,
  index: () => null,
};

const db = (o = {}) =>
  managerDb({
    payments: [
      payment({
        id: 'pay-9',
        tutar: 1000000,
        tarih: '2026-12-05',
        yontem: 'nakit',
        not_metni: 'yanlış',
        kaydeden: 'sakin-2',
        karar_veren: 'user-1',
        ...o,
      }),
    ],
  });

describe('Ödeme düzeltme (yönetici)', () => {
  it('defterdeki ödemeye dokununca düzelt, onayı geri al ve sil seçenekleri çıkar', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/yonetici/daireler/unit-1', routes, { db: db() });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    expect(dialogs.lastSheet().options).toEqual(
      expect.arrayContaining([tr.payment.edit, tr.payment.revert, tr.payment.cancel]),
    );
  });

  it('dekontlu ödemede defterden dekont incelenebilir', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: db({ dekont_url: 'bld-1/unit-1/1.jpg' }),
    });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    expect(dialogs.lastSheet().options[0]).toBe(tr.review.open);
  });

  it('onay bekleyen ödemeye dokununca dekont ve onay ekranı açılır', async () => {
    const { router } = await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: db({ dekont_url: 'bld-1/unit-1/1.jpg', durum: 'onay_bekliyor', karar_veren: null }),
    });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    await waitFor(() => expect(router).toHavePathname('/dekont-incele'));
  });

  it('yöneticinin kendi kaydettiği ödemede onayı geri al yoktur', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: db({ kaydeden: 'user-1', karar_veren: 'user-1' }),
    });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    expect(dialogs.lastSheet().options).not.toContain(tr.payment.revert);
    expect(dialogs.lastSheet().options).toContain(tr.payment.edit);
  });

  it('iptal edilmiş ödemede işlem menüsü açılmaz', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: db({ durum: 'iptal', iptal_at: '2026-12-06T00:00:00Z' }),
    });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    expect(dialogs.sheet).not.toHaveBeenCalled();
  });

  it('onayı geri al onaylatıp revert_payment_approval çağırır', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: db(),
      rpc: { revert_payment_approval: () => null },
    });
    await fireEvent.press(await screen.findByText('+10.000,00 ₺'));
    await dialogs.chooseSheet(tr.payment.revert);
    await dialogs.pressAlert(tr.payment.revert);
    await waitFor(() =>
      expect(backend.rpcCalls('revert_payment_approval')).toEqual([{ p_payment: 'pay-9' }]),
    );
  });

  it('düzelt ekranı mevcut değerlerle açılır ve update_payment çağırır', async () => {
    const { backend } = await renderScreen('/odeme-duzelt?unit=unit-1&payment=pay-9', routes, {
      db: db(),
      rpc: { update_payment: () => null },
    });
    const amount = await screen.findByTestId('payment-amount');
    expect(amount.props.value).toBe('10.000,00');
    expect(screen.getByDisplayValue('yanlış')).toBeTruthy();
    await fireEvent.changeText(amount, '600');
    await fireEvent.press(screen.getByTestId('save-payment'));
    await waitFor(() =>
      expect(backend.rpcCalls('update_payment')).toEqual([
        {
          p_payment: 'pay-9',
          p_tutar: 60000,
          p_tarih: '2026-12-05',
          p_yontem: 'nakit',
          p_not: 'yanlış',
        },
      ]),
    );
  });
});
