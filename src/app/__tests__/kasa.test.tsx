import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Review from '@/app/dekont-incele';
import Cash from '@/app/yonetici/kasa/index';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { managerDb, payment } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { 'yonetici/kasa/index': Cash, 'dekont-incele': Review, index: () => null };

const cashSummary = () => ({
  donem: '2026-12',
  gelir: 0,
  gider: 0,
  bakiye: 0,
  aidat_beklenen: 0,
  kategoriler: [],
});

const pendingDb = (o = {}) =>
  managerDb({
    payments: [
      payment({
        id: 'pay-bekleyen',
        durum: 'onay_bekliyor',
        tutar: 300000,
        odeyen_ad: 'Ayşe Kaya',
        ilgili_donemler: ['2026-11', '2026-12'],
        dekont_url: 'bld-1/unit-1/1.pdf',
        ...o,
      }),
    ],
  });

describe('Kasa — onay bekleyen ödemeler (AD-04, DK-01, DK-02)', () => {
  it('bekleyen ödemeyi daire, tutar ve seçilen aylarla gösterir; dekont uyarısı altta', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: { cash_summary: cashSummary },
    });
    expect(await screen.findByText(/Daire 3 · Ayşe Kaya/)).toBeTruthy();
    expect(screen.getAllByText('3.000,00 ₺').length).toBeGreaterThan(0);
    expect(screen.getByText(/Aylar: /)).toBeTruthy();
    expect(screen.getByText(tr.receipt.disclaimerManager)).toBeTruthy();
  });

  it('Onayla approve_payment çağırır ve onay mesajı gösterir', async () => {
    const { backend } = await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: { cash_summary: cashSummary, approve_payment: () => null },
    });
    await fireEvent.press(await screen.findByText(tr.cash.approve));
    await waitFor(() =>
      expect(backend.rpcCalls('approve_payment')).toEqual([{ p_payment: 'pay-bekleyen' }]),
    );
    expect(await screen.findByText(tr.cash.approved)).toBeTruthy();
  });

  it('Reddet sorulan nedenle reject_payment çağırır', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: { cash_summary: cashSummary, reject_payment: () => null },
    });
    await fireEvent.press(await screen.findByText(tr.cash.reject));
    await dialogs.answerPrompt('  Tutar eksik  ', tr.cash.reject);
    await waitFor(() => expect(backend.rpcCalls('reject_payment')).toHaveLength(1));
    expect(backend.rpcCalls('reject_payment')[0]).toMatchObject({
      p_payment: 'pay-bekleyen',
      p_neden: 'Tutar eksik',
    });
  });

  it('boş ret nedeninde varsayılan metin gider', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: { cash_summary: cashSummary, reject_payment: () => null },
    });
    await fireEvent.press(await screen.findByText(tr.cash.reject));
    await dialogs.answerPrompt('', tr.cash.reject);
    await waitFor(() =>
      expect(backend.rpcCalls('reject_payment')[0]).toMatchObject({
        p_neden: tr.cash.rejectDefault,
      }),
    );
  });

  it('sunucu reddederse hata mesajı gösterilir', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: {
        cash_summary: cashSummary,
        approve_payment: () => {
          throw new Error('yetki_yok');
        },
      },
    });
    await fireEvent.press(await screen.findByText(tr.cash.approve));
    expect(await screen.findByText(tr.errors.yetki_yok)).toBeTruthy();
  });

  it('dekont düğmesi inceleme ekranını açar: dekont, paylaş ve uyarı orada', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb(),
      rpc: { cash_summary: cashSummary },
    });
    await fireEvent.press(await screen.findByText(tr.review.open));
    expect(await screen.findByText(tr.review.openPdf)).toBeTruthy();
    expect(screen.getByText(tr.receipt.share)).toBeTruthy();
    expect(screen.getAllByText(tr.receipt.disclaimerManager).length).toBeGreaterThan(0);
  });

  it('bekleyen ödemenin dekontu onay ve ret düğmelerinin yanında görünür', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb({ dekont_url: 'bld-1/unit-1/1.jpg' }),
      rpc: { cash_summary: cashSummary },
    });
    expect(await screen.findByLabelText(tr.review.thumb)).toBeTruthy();
  });

  it('dekontsuz bekleyen ödemede dekont eklenmediği yazar', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb({ dekont_url: null }),
      rpc: { cash_summary: cashSummary },
    });
    expect(await screen.findByText(tr.review.noReceipt)).toBeTruthy();
  });

  it('dekontsuz ödemede dekont düğmesi yok', async () => {
    await renderScreen('/yonetici/kasa', routes, {
      db: pendingDb({ dekont_url: null }),
      rpc: { cash_summary: cashSummary },
    });
    await screen.findByText(tr.cash.approve);
    expect(screen.queryByText(tr.review.open)).toBeNull();
  });
});
