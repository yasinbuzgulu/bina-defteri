import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Report from '@/app/rapor';
import { tr } from '@/i18n/tr';
import { currentPeriod } from '@/lib/date';
import { charge, managerDb, occupancy, payment, residentDb, unit } from '@/test/factories';
import { renderScreen } from '@/test/render';

let mockShareError: Error | null = null;
const mockShared: unknown[] = [];
const mockHtml: { html: string; fileName: string; title: string; landscape?: boolean }[] = [];
jest.mock('@/features/report/share', () => ({
  shareReportPdf: (input: unknown) => {
    mockShared.push(input);
    return mockShareError ? Promise.reject(mockShareError) : Promise.resolve();
  },
  shareHtmlPdf: (o: any) => {
    mockHtml.push(o);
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
  mockHtml.length = 0;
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

const YEAR = Number(currentPeriod().slice(0, 4));

/** İki daire: 3 numara (Ayşe Kaya) Ocak'ı ödedi, Şubat'ı ödemedi; 4 numara boş ve borçsuz. */
const yearDb = () => {
  const d = managerDb({
    units: [unit(), unit({ id: 'unit-2', ad: '4', sira: 4 })],
    payments: [payment({ tutar: 150000, tarih: `${YEAR}-01-05`, durum: 'onaylandi' })],
  });
  d.occupancies = [occupancy()];
  d.charge_balances = [
    charge(`${YEAR}-01`, { odenen: 150000 }),
    charge(`${YEAR}-02`, { son_odeme: `${YEAR}-02-10` }),
  ];
  return d;
};

describe('Rapor türleri (RP-03..07)', () => {
  it('rapor türlerini listeler; varsayılan aylık rapordur', async () => {
    await renderScreen('/rapor?donem=2026-11', routes, {
      db: db(),
      rpc: { cash_summary: cashSummary },
    });
    for (const k of ['aylik', 'cizelge', 'borclular', 'ekstre', 'yillik'] as const) {
      expect(await screen.findByText(tr.report.types[k].title)).toBeTruthy();
    }
    expect(
      screen.getByRole('radio', { name: tr.report.types.aylik.title }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(await screen.findByText(tr.report.duesTitle('Kasım 2026'))).toBeTruthy();
  });

  it('aidat çizelgesi: daire × ay tablosu, yatay PDF, kişisel veri uyarısı', async () => {
    await renderScreen('/rapor', routes, { db: yearDb(), rpc: { cash_summary: cashSummary } });
    await fireEvent.press(
      await screen.findByRole('radio', { name: tr.report.types.cizelge.title }),
    );
    expect(await screen.findByText(tr.report.help.cizelge)).toBeTruthy();
    expect(await screen.findByRole('header', { name: String(YEAR) })).toBeTruthy();
    expect(await screen.findByLabelText(tr.report.matrixTitle(YEAR))).toBeTruthy();
    await fireEvent(screen.getByLabelText(tr.report.hideNames), 'valueChange', false);
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockHtml).toHaveLength(1));
    expect(mockHtml[0].landscape).toBe(true);
    expect(mockHtml[0].fileName).toMatch(/aidat-cizelgesi\.pdf$/);
    expect(mockHtml[0].html).toContain('Ayşe Kaya');
    expect(mockHtml[0].html).toContain('class="cell odendi"');
    expect(mockHtml[0].html).toContain('kişisel veri içerir');
    expect(mockShared).toHaveLength(0);
  });

  it('borçlu listesi yalnız borcu olan daireleri içerir', async () => {
    await renderScreen('/rapor', routes, { db: yearDb(), rpc: { cash_summary: cashSummary } });
    await fireEvent.press(
      await screen.findByRole('radio', { name: tr.report.types.borclular.title }),
    );
    expect(await screen.findByText(tr.report.help.borclular)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(tr.report.create)).toBeTruthy());
    await fireEvent(screen.getByLabelText(tr.report.hideNames), 'valueChange', false);
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockHtml).toHaveLength(1));
    expect(mockHtml[0].html).toContain('Ayşe Kaya');
    expect(mockHtml[0].html).toContain('1.500,00 ₺');
    expect(mockHtml[0].html).not.toContain('>4<');
  });

  it('çizelge ve borçlu listesinde sakin adları varsayılan olarak gizlenir', async () => {
    await renderScreen('/rapor', routes, { db: yearDb(), rpc: { cash_summary: cashSummary } });
    for (const k of ['cizelge', 'borclular'] as const) {
      await fireEvent.press(await screen.findByRole('radio', { name: tr.report.types[k].title }));
      expect(await screen.findByLabelText(tr.report.hideNames)).toBeTruthy();
      await waitFor(() => expect(screen.getByText(tr.report.create)).toBeTruthy());
      await fireEvent.press(screen.getByText(tr.report.create));
    }
    await waitFor(() => expect(mockHtml).toHaveLength(2));
    for (const h of mockHtml) {
      expect(h.html).not.toContain('Ayşe Kaya');
      expect(h.html).toContain('A*** K***');
    }
  });

  it('daire ekstresi seçilen dairenin hareketlerini yürüyen bakiyeyle verir', async () => {
    await renderScreen('/rapor', routes, { db: yearDb(), rpc: { cash_summary: cashSummary } });
    await fireEvent.press(await screen.findByRole('radio', { name: tr.report.types.ekstre.title }));
    expect(await screen.findByText(tr.report.help.ekstre)).toBeTruthy();
    await fireEvent.press(await screen.findByRole('radio', { name: tr.report.unitLabel('3') }));
    await waitFor(() => expect(screen.getByText(tr.report.preview.movements)).toBeTruthy());
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockHtml).toHaveLength(1));
    expect(mockHtml[0].html).toContain('Daire 3');
    expect(mockHtml[0].html).toContain('Ayşe Kaya');
    expect(mockHtml[0].html).toContain(`Şubat ${YEAR} aidatı`);
    expect(mockHtml[0].fileName).toMatch(/daire-3/);
  });

  it('yıllık faaliyet raporu her ay için kasa özetini ister ve kişi adı içermez', async () => {
    const { backend } = await renderScreen('/rapor', routes, {
      db: yearDb(),
      rpc: { cash_summary: cashSummary },
    });
    await fireEvent.press(await screen.findByRole('radio', { name: tr.report.types.yillik.title }));
    expect(await screen.findByText(tr.report.help.yillik)).toBeTruthy();
    await waitFor(() =>
      expect(backend.rpcCalls('cash_summary').map((c) => c.p_donem)).toContain(`${YEAR}-01`),
    );
    await waitFor(() => expect(screen.getByText(tr.report.preview.months)).toBeTruthy());
    await fireEvent.press(screen.getByText(tr.report.create));
    await waitFor(() => expect(mockHtml).toHaveLength(1));
    expect(mockHtml[0].html).toContain(tr.report.types.yillik.title);
    expect(mockHtml[0].html).not.toContain('Ayşe Kaya');
    expect(mockHtml[0].html).not.toContain('kişisel veri içerir');
  });
});
