import { buildAnnual, buildAnnualHtml, type AnnualMonth } from '../annual';
import { buildDebtors, buildDebtorsHtml } from '../debtors';
import { reportShell } from '../layout';
import { buildStatement, buildStatementHtml } from '../statement';

const at = new Date('2026-12-08T10:00:00');
const building = { ad: 'Lale Apartmanı', adres: 'Moda Cd. 12' };

describe('reportShell (RP-03)', () => {
  it('başlık, dönem, adres, tarih ve marka', () => {
    const html = reportShell({
      docType: 'Aylık rapor',
      building,
      period: 'Kasım 2026',
      body: '<p>gövde</p>',
      generatedAt: at,
    });
    expect(html).toContain('Lale Apartmanı');
    expect(html).toContain('Kasım 2026');
    expect(html).toContain('Moda Cd. 12');
    expect(html).toContain('8 Ara 2026');
    expect(html).toContain('Bina Defteri');
    expect(html).toContain('<p>gövde</p>');
    expect(html).toContain('A4 portrait');
    expect(html).not.toContain('kişisel veri içerir');
  });

  it('gizli raporda uyarı şeridi ve yatay sayfa', () => {
    const html = reportShell({
      docType: 'Aidat çizelgesi',
      building: { ad: '<x>', adres: null },
      period: '2026',
      body: '',
      generatedAt: at,
      confidential: true,
      landscape: true,
    });
    expect(html).toContain('kişisel veri içerir');
    expect(html).toContain('A4 landscape');
    expect(html).toContain('&lt;x&gt;');
  });
});

describe('Borçlu listesi (RP-05)', () => {
  const rows = buildDebtors({
    units: [
      { id: 'u1', ad: '1', residents: 'Ali Çelik' },
      { id: 'u2', ad: '2', residents: 'Ece Su' },
      { id: 'u3', ad: '3', residents: '' },
    ],
    charges: [
      { unit_id: 'u1', donem: '2026-10', kalan: 150000, son_odeme: '2026-10-10' },
      { unit_id: 'u1', donem: '2026-11', kalan: 150000, son_odeme: '2026-11-10' },
      { unit_id: 'u1', donem: '2026-12', kalan: 150000, son_odeme: '2026-12-10' },
      { unit_id: 'u2', donem: '2026-12', kalan: 50000, son_odeme: '2026-12-10' },
      { unit_id: 'u3', donem: '2026-12', kalan: 0, son_odeme: '2026-12-10' },
    ],
    today: '2026-12-08',
  });

  it('yalnız borcu olan daireler, en çok borçlu üstte', () => {
    expect(rows.map((r) => r.unit)).toEqual(['1', '2']);
  });

  it('açık dönemler, en eski vade, gecikmiş ve toplam', () => {
    expect(rows[0]).toMatchObject({
      periods: ['2026-10', '2026-11', '2026-12'],
      oldestDue: '2026-10-10',
      overdue: 300000,
      total: 450000,
    });
    expect(rows[1]).toMatchObject({ overdue: 0, total: 50000 });
  });

  it('HTML: gizli, toplamlar ve dönem listesi', () => {
    const html = buildDebtorsHtml({ building, rows, generatedAt: at });
    expect(html).toContain('kişisel veri içerir');
    expect(html).toContain('Ali Çelik');
    expect(html).toContain('Eki, Kas, Ara 2026');
    expect(html).toContain('5.000,00 ₺'); // toplam borç 4.500 + 500
    expect(html).toContain('3.000,00 ₺'); // gecikmiş
  });

  it('borçlu yoksa olumlu boş durum', () => {
    const html = buildDebtorsHtml({ building, rows: [], generatedAt: at });
    expect(html).toContain('Borçlu daire yok');
  });
});

describe('Daire ekstresi (RP-06)', () => {
  const s = buildStatement({
    charges: [
      {
        donem: '2026-10',
        tip: 'aidat',
        aciklama: null,
        tutar: 150000,
        son_odeme: '2026-10-10',
        iptal_at: null,
      },
      {
        donem: '2026-11',
        tip: 'ek',
        aciklama: 'Çatı',
        tutar: 50000,
        son_odeme: '2026-11-20',
        iptal_at: null,
      },
      {
        donem: '2026-11',
        tip: 'aidat',
        aciklama: null,
        tutar: 150000,
        son_odeme: '2026-11-10',
        iptal_at: '2026-11-02T00:00:00Z',
      },
    ],
    payments: [
      { tarih: '2026-10-05', tutar: 150000, yontem: 'havale', durum: 'onaylandi' },
      { tarih: '2026-11-25', tutar: 20000, yontem: 'nakit', durum: 'onay_bekliyor' },
      { tarih: '2026-11-26', tutar: 10000, yontem: 'nakit', durum: 'reddedildi' },
    ],
  });

  it('kronolojik sıra (borç dönem başında) ve yürüyen bakiye; iptal edilen borç ve onaysız ödeme bakiyeye girmez', () => {
    expect(s.lines.map((l) => [l.date, l.balance])).toEqual([
      ['2026-10-01', 150000],
      ['2026-10-05', 0],
      ['2026-11-01', 50000],
      ['2026-11-25', 50000],
    ]);
    expect(s.lines[3]).toMatchObject({ pending: true });
  });

  it('toplamlar', () => {
    expect(s).toMatchObject({ charged: 200000, paid: 150000, balance: 50000 });
  });

  it('HTML: daire, sakin, satırlar ve bakiye', () => {
    const html = buildStatementHtml({
      building,
      unit: { ad: '4', residents: 'Ali Çelik' },
      statement: s,
      generatedAt: at,
    });
    expect(html).toContain('Daire 4');
    expect(html).toContain('Ali Çelik');
    expect(html).toContain('Ekim 2026 aidatı');
    expect(html).toContain('Çatı');
    expect(html).toContain('Onay bekliyor');
    expect(html).toContain('500,00 ₺');
    expect(html).toContain('yalnız bu dairenin sakiniyle');
  });
});

describe('Yıllık faaliyet raporu (RP-07)', () => {
  const months: AnnualMonth[] = [
    {
      donem: '2026-01',
      gelir: 300000,
      gider: 100000,
      bakiye: 1200000,
      aidat_beklenen: 300000,
      kategoriler: [{ kategori: 'temizlik', tutar: 100000 }],
    },
    {
      donem: '2026-02',
      gelir: 150000,
      gider: 250000,
      bakiye: 1100000,
      aidat_beklenen: 300000,
      kategoriler: [
        { kategori: 'temizlik', tutar: 100000 },
        { kategori: 'tamirat', tutar: 150000 },
      ],
    },
  ];
  const a = buildAnnual(months, [
    { donem: '2026-01', tip: 'aidat', tutar: 300000, odenen: 300000 },
    { donem: '2026-02', tip: 'aidat', tutar: 300000, odenen: 150000 },
    { donem: '2026-02', tip: 'ek', tutar: 99999, odenen: 0 },
  ]);

  it('açılış/kapanış bakiyesi ve yıl toplamları', () => {
    expect(a).toMatchObject({
      opening: 1000000,
      closing: 1100000,
      income: 450000,
      expense: 350000,
    });
  });

  it('kategoriler yıl boyunca toplanır, büyükten küçüğe', () => {
    expect(a.categories).toEqual([
      { kategori: 'temizlik', tutar: 200000 },
      { kategori: 'tamirat', tutar: 150000 },
    ]);
  });

  it('ay ay aidat tahsilat oranı (yalnız aidat)', () => {
    expect(a.months.map((m) => m.rate)).toEqual([100, 50]);
    expect(a.duesRate).toBe(75);
  });

  it('HTML kişisel veri içermez ve paylaşıma uygundur', () => {
    const html = buildAnnualHtml({ building, year: 2026, annual: a, generatedAt: at });
    expect(html).not.toContain('kişisel veri içerir');
    expect(html).toContain('Ocak');
    expect(html).toContain('Şubat');
    expect(html).toContain('Tamirat');
    expect(html).toContain('10.000,00 ₺');
    expect(html).toContain('11.000,00 ₺');
    expect(html).toContain('%75');
  });

  it('veri yoksa', () => {
    const empty = buildAnnual([], []);
    expect(empty).toMatchObject({ opening: 0, closing: 0, income: 0, expense: 0, duesRate: null });
    expect(buildAnnualHtml({ building, year: 2026, annual: empty, generatedAt: at })).toContain(
      'Bu yıl için kayıt yok',
    );
  });
});
