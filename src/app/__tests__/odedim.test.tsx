import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import IPaid from '@/app/odedim';
import { tr } from '@/i18n/tr';
import { charge, residentDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { odedim: IPaid, index: () => null };

const threeOpenMonths = () =>
  residentDb({
    charges: [charge('2026-10'), charge('2026-11', { tutar: 225000 }), charge('2026-12')],
  });

describe('Ödedim (AD-04, DK-01, DK-02, DK-03)', () => {
  it('açık ayları çip olarak gösterir; seçilen ayların kalanı tutara yazılır', async () => {
    await renderScreen('/odedim', routes, { db: threeOpenMonths() });
    const kas = await screen.findByLabelText(/^Kas 2026/);
    await fireEvent.press(kas);
    await fireEvent.press(screen.getByLabelText(/^Ara 2026/));
    expect(screen.getByDisplayValue('3.750,00')).toBeTruthy();
    // seçimi geri almak tutarı da düşürür
    await fireEvent.press(screen.getByLabelText(/^Kas 2026/));
    expect(screen.getByDisplayValue('1.500,00')).toBeTruthy();
  });

  it('gönderince submit_payment ayları ve kuruş tutarı iletir', async () => {
    const { backend } = await renderScreen('/odedim', routes, {
      db: threeOpenMonths(),
      rpc: { submit_payment: () => 'pay-yeni' },
    });
    await fireEvent.press(await screen.findByLabelText(/^Ara 2026/));
    await fireEvent.press(screen.getByLabelText(/^Kas 2026/));
    await fireEvent.press(screen.getByText(tr.iPaid.send));
    await waitFor(() => expect(backend.rpcCalls('submit_payment')).toHaveLength(1));
    expect(backend.rpcCalls('submit_payment')[0]).toMatchObject({
      p_unit: 'unit-1',
      p_tutar: 375000,
      p_yontem: 'havale',
      p_donemler: expect.arrayContaining(['2026-11', '2026-12']),
    });
  });

  it('geçersiz tutarda hata gösterir ve bildirim göndermez', async () => {
    const { backend } = await renderScreen('/odedim', routes, {
      db: residentDb({ charges: [] }),
    });
    await fireEvent.changeText(await screen.findByLabelText(tr.iPaid.amount), 'abc');
    await fireEvent.press(screen.getByText(tr.iPaid.send));
    expect(await screen.findByText(tr.errors.gecersiz_tutar)).toBeTruthy();
    expect(backend.rpcCalls('submit_payment')).toHaveLength(0);
  });

  it('tek açık ay varsa ay seçimi gösterilmez', async () => {
    await renderScreen('/odedim', routes, { db: residentDb({ charges: [charge('2026-12')] }) });
    await screen.findByText(tr.iPaid.body);
    expect(screen.queryByText(tr.iPaid.monthsLabel)).toBeNull();
  });

  it('dekontların doğrulanmadığını söyler', async () => {
    await renderScreen('/odedim', routes, { db: residentDb() });
    expect(await screen.findByText(tr.receipt.disclaimerResident)).toBeTruthy();
  });

  it('başka uygulamadan paylaşılan dekont seçili gelir ve dairenin klasörüne yüklenir', async () => {
    const { backend } = await renderScreen(
      '/odedim?dekontUri=file%3A%2F%2F%2Ftmp%2Fdekont.pdf&dekontType=application%2Fpdf&dekontAd=dekont.pdf',
      routes,
      { db: residentDb({ charges: [charge('2026-12')] }), rpc: { submit_payment: () => 'p' } },
    );
    expect(await screen.findByText('dekont.pdf')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(tr.iPaid.amount), '1500');
    await fireEvent.press(screen.getByText(tr.iPaid.send));
    await waitFor(() => expect(backend.rpcCalls('submit_payment')).toHaveLength(1));
    expect(backend.uploads[0]).toMatch(/^bld-1\/unit-1\/\d+\.pdf$/);
    expect(backend.rpcCalls('submit_payment')[0].p_dekont_url).toBe(backend.uploads[0]);
  });
});
