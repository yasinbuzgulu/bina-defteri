import { buildReportHtml, escapeHtml, reportFileName, type ReportInput } from '../html';

const base: ReportInput = {
  kind: 'paylasim',
  building: { ad: 'Lale <Apartmanı>', adres: 'Moda Cd. 12' },
  donem: '2026-12',
  cash: {
    gelir: 1100000,
    gider: 646625,
    bakiye: 2403500,
    aidat_beklenen: 1850000,
    kategoriler: [
      { kategori: 'temizlik', tutar: 400000 },
      { kategori: 'elektrik', tutar: 182550 },
    ],
  },
  expenses: [
    { tarih: '2026-12-05', aciklama: 'Merdiven temizliği', kategori: 'temizlik', tutar: 400000 },
  ],
  dues: { expected: 1850000, collected: 1100000, paidUnits: 7, unitCount: 12 },
  units: [{ unit: '4', residents: 'Ali Çelik', charged: 150000, paid: 0, totalDebt: 375000 }],
  generatedAt: new Date('2026-12-08T10:00:00'),
};

describe('buildReportHtml', () => {
  it('paylaşım raporu kişisel veri (sakin adı, daire dökümü) içermez', () => {
    const html = buildReportHtml(base);
    expect(html).not.toContain('Ali Çelik');
    expect(html).not.toContain('Daire dökümü');
    expect(html).toContain('7/12 daire ödedi');
    expect(html).toContain('24.035,00 ₺');
    expect(html).toContain('Merdiven temizliği');
  });

  it('yönetici raporu daire dökümünü ve uyarıyı içerir', () => {
    const html = buildReportHtml({ ...base, kind: 'yonetici' });
    expect(html).toContain('Ali Çelik');
    expect(html).toContain('3.750,00 ₺');
    expect(html).toContain('kişisel veri içerir');
  });

  it('kullanıcı metnini kaçışlar (HTML enjeksiyonu yok)', () => {
    const html = buildReportHtml({
      ...base,
      expenses: [
        { tarih: '2026-12-05', aciklama: '<script>x</script>', kategori: 'diger', tutar: 1 },
      ],
    });
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Lale &lt;Apartmanı&gt;');
  });

  it('gider ve aidat yoksa boş durum metni yazar', () => {
    const html = buildReportHtml({
      ...base,
      cash: { ...base.cash, gider: 0, kategoriler: [] },
      expenses: [],
      dues: { expected: 0, collected: 0, paidUnits: 0, unitCount: 12 },
    });
    expect(html).toContain('Bu ay gider kaydı yok.');
    expect(html).toContain('aidat oluşturulmamış');
  });
});

describe('yardımcılar', () => {
  it('escapeHtml', () => expect(escapeHtml(`a&b"'`)).toBe('a&amp;b&quot;&#39;'));
  it('dosya adı Türkçe karakter içermez', () =>
    expect(reportFileName('Lale Apartmanı', '2026-12', 'paylasim')).toBe(
      'lale-apartmani-aralik-2026-rapor.pdf',
    ));
});
