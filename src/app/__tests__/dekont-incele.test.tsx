import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Review from '@/app/dekont-incele';
import Cash from '@/app/yonetici/kasa/index';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { managerDb, payment } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { 'dekont-incele': Review, 'yonetici/kasa/index': Cash, index: () => null };

const cashSummary = () => ({
  donem: '2026-12',
  gelir: 0,
  gider: 0,
  bakiye: 0,
  aidat_beklenen: 0,
  kategoriler: [],
});

const db = (o = {}) =>
  managerDb({
    payments: [
      payment({
        id: 'pay-1',
        durum: 'onay_bekliyor',
        tutar: 300000,
        odeyen_ad: 'Ayşe Kaya',
        ilgili_donemler: ['2026-11', '2026-12'],
        not_metni: 'Kasım + Aralık',
        dekont_url: 'bld-1/unit-1/1.jpg',
        ...o,
      }),
    ],
  });

describe('Dekont inceleme (TF-06)', () => {
  it('kasadaki bekleyen ödemeye dokununca dekont ekranı açılır', async () => {
    const { router } = await renderScreen('/yonetici/kasa', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    await fireEvent.press(await screen.findByText(tr.review.open));
    await waitFor(() => expect(router).toBeDefined());
    expect(await screen.findByLabelText(tr.review.receiptImage)).toBeTruthy();
  });

  it('dekont görseli, tutar, daire, ödeyen, aylar ve not tek ekranda', async () => {
    await renderScreen('/dekont-incele?id=pay-1', routes, { db: db() });
    expect(await screen.findByLabelText(tr.review.receiptImage)).toBeTruthy();
    expect(screen.getByText('3.000,00 ₺')).toBeTruthy();
    expect(screen.getByText(/Daire 3/)).toBeTruthy();
    expect(screen.getByText(/Ayşe Kaya/)).toBeTruthy();
    expect(screen.getByText(/Kas, Ara 2026/)).toBeTruthy();
    expect(screen.getByText(/Kasım \+ Aralık/)).toBeTruthy();
    expect(screen.getByText(tr.receipt.disclaimerManager)).toBeTruthy();
  });

  it('Onayla approve_payment çağırır', async () => {
    const { backend } = await renderScreen('/dekont-incele?id=pay-1', routes, {
      db: db(),
      rpc: { approve_payment: () => null },
    });
    await fireEvent.press(await screen.findByText(tr.cash.approve));
    await waitFor(() =>
      expect(backend.rpcCalls('approve_payment')).toEqual([{ p_payment: 'pay-1' }]),
    );
  });

  it('Reddet nedeni sorar ve reject_payment çağırır', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/dekont-incele?id=pay-1', routes, {
      db: db(),
      rpc: { reject_payment: () => null },
    });
    await fireEvent.press(await screen.findByText(tr.cash.reject));
    await dialogs.answerPrompt('Tutar eksik', tr.cash.reject);
    await waitFor(() =>
      expect(backend.rpcCalls('reject_payment')[0]).toMatchObject({
        p_payment: 'pay-1',
        p_neden: 'Tutar eksik',
      }),
    );
  });

  it('PDF dekontta görsel yerine "PDF\'i aç" düğmesi', async () => {
    await renderScreen('/dekont-incele?id=pay-1', routes, {
      db: db({ dekont_url: 'bld-1/unit-1/1.pdf' }),
    });
    expect(await screen.findByText(tr.review.openPdf)).toBeTruthy();
    expect(screen.queryByLabelText(tr.review.receiptImage)).toBeNull();
  });

  it('dekont yoksa söyler; onaylanmış ödemede onay düğmeleri yok', async () => {
    await renderScreen('/dekont-incele?id=pay-1', routes, {
      db: db({ dekont_url: null, durum: 'onaylandi' }),
    });
    expect(await screen.findByText(tr.review.noReceipt)).toBeTruthy();
    expect(screen.queryByText(tr.cash.approve)).toBeNull();
  });
});
