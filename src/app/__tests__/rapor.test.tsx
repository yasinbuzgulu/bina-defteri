import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Report from '@/app/rapor';
import { tr } from '@/i18n/tr';
import { charge, managerDb, residentDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

let mockShareError: Error | null = null;
const mockShared: unknown[] = [];
jest.mock('@/features/report/share', () => ({
  shareReportPdf: (input: unknown) => {
    mockShared.push(input);
    return mockShareError ? Promise.reject(mockShareError) : Promise.resolve();
  },
}));

const routes = { rapor: Report, index: () => null };

const cashSummary = (args: Record<string, any>) => ({
  donem: args.p_donem,
  gelir: 300000,
  gider: 120000,
  bakiye: 980000,
  aidat_beklenen: 300000,
  kategoriler: [],
});

const db = () => {
  const d = managerDb();
  d.charge_balances = [charge('2026-11', { odenen: 150000 })];
  return d;
};

beforeEach(() => {
  mockShareError = null;
  mockShared.length = 0;
});

describe('Rapor (RP-01, RP-02)', () => {
  it('sakin rapor oluşturamaz', async () => {
    await renderScreen('/rapor', routes, { db: residentDb() });
    expect(await screen.findByText(tr.report.managerOnly)).toBeTruthy();
    expect(screen.queryByText(tr.report.create)).toBeNull();
  });

  it('bildirimden gelen dönemi açar ve kasa özetini o ay için ister', async () => {
    const { backend } = await renderScreen('/rapor?donem=2026-11', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    expect(await screen.findByText(tr.report.duesTitle('Kasım 2026'))).toBeTruthy();
    expect(backend.rpcCalls('cash_summary')[0]).toMatchObject({ p_donem: '2026-11' });
    expect(screen.getByText('9.800,00 ₺')).toBeTruthy();
  });

  it('geçersiz dönem parametresinde içinde bulunulan aya döner', async () => {
    const { backend } = await renderScreen('/rapor?donem=2026-13', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    await waitFor(() => expect(backend.rpcCalls('cash_summary').length).toBeGreaterThan(0));
    expect(backend.rpcCalls('cash_summary')[0].p_donem).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    expect(backend.rpcCalls('cash_summary')[0].p_donem).not.toBe('2026-13');
  });

  it('paylaşım raporuna daire dökümü girmez (kişisel veri)', async () => {
    await renderScreen('/rapor?donem=2026-11', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    await screen.findByText(tr.report.duesTitle('Kasım 2026'));
    expect(screen.queryByText(tr.report.unitsTitle)).toBeNull();
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockShared).toHaveLength(1));
    expect(mockShared[0]).toMatchObject({ kind: 'paylasim', donem: '2026-11', units: undefined });
  });

  it('yönetici raporu daire dökümünü içerir', async () => {
    await renderScreen('/rapor?donem=2026-11', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    await fireEvent.press(await screen.findByText(tr.report.kindManager));
    expect(await screen.findByText(tr.report.unitsTitle)).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockShared).toHaveLength(1));
    expect(mockShared[0]).toMatchObject({
      kind: 'yonetici',
      units: [expect.objectContaining({ unit: '3', charged: 150000, paid: 150000 })],
    });
  });

  it('PDF oluşturulamazsa nedenini söyler', async () => {
    mockShareError = new Error('baglanti');
    await renderScreen('/rapor?donem=2026-11', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    await screen.findByText(tr.report.duesTitle('Kasım 2026'));
    await fireEvent.press(screen.getByText(tr.report.create));
    expect(await screen.findByText(new RegExp(`^${tr.report.failed}`))).toBeTruthy();
  });
});
