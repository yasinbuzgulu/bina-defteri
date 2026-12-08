import { buildDuesMatrix, buildMatrixHtml, cellStatus, type MatrixCharge } from '../matrix';

const ch = (unit_id: string, donem: string, o: Partial<MatrixCharge> = {}): MatrixCharge => ({
  unit_id,
  donem,
  tip: 'aidat',
  tutar: 150000,
  odenen: 0,
  son_odeme: `${donem}-10`,
  ...o,
});

const units = [
  { id: 'u1', ad: '1', residents: 'Ali Çelik' },
  { id: 'u2', ad: '2', residents: '' },
];

describe('cellStatus (RP-04)', () => {
  const today = '2026-12-08';
  it('borç yoksa "yok"', () => expect(cellStatus([], today)).toBe('yok'));
  it('tamamı ödendiyse "odendi"', () =>
    expect(cellStatus([ch('u1', '2026-11', { odenen: 150000 })], today)).toBe('odendi'));
  it('bir kısmı ödendiyse "kismi"', () =>
    expect(cellStatus([ch('u1', '2026-11', { odenen: 50000 })], today)).toBe('kismi'));
  it('hiç ödenmemiş ve vadesi geçmişse "gecikti"', () =>
    expect(cellStatus([ch('u1', '2026-11')], today)).toBe('gecikti'));
  it('hiç ödenmemiş ama vadesi gelmemişse "bekliyor"', () =>
    expect(cellStatus([ch('u1', '2026-12', { son_odeme: '2026-12-10' })], today)).toBe('bekliyor'));
  it('vade günü henüz gecikme sayılmaz', () =>
    expect(cellStatus([ch('u1', '2026-12', { son_odeme: today })], today)).toBe('bekliyor'));
});

describe('buildDuesMatrix (RP-04)', () => {
  const charges = [
    ch('u1', '2026-01', { odenen: 150000 }),
    ch('u1', '2026-02', { odenen: 100000 }),
    ch('u1', '2026-02', { tip: 'ek', tutar: 50000, odenen: 0 }),
    ch('u2', '2026-01'),
    ch('u2', '2025-12', { odenen: 0 }), // başka yıl: sayılmaz
  ];
  const m = buildDuesMatrix({ units, charges, year: 2026, today: '2026-12-08' });

  it('her daire için 12 ay hücresi üretir', () => {
    expect(m.months).toHaveLength(12);
    expect(m.months[0]).toBe('2026-01');
    expect(m.rows.map((r) => r.cells.length)).toEqual([12, 12]);
  });

  it('ek borç da aynı ayın hücresine katılır', () => {
    const feb = m.rows[0].cells[1];
    expect(feb).toMatchObject({ tutar: 200000, odenen: 100000, status: 'kismi' });
  });

  it('daire toplamları yalnız o yılın borçlarını sayar', () => {
    expect(m.rows[0]).toMatchObject({ charged: 350000, paid: 250000, remaining: 100000 });
    expect(m.rows[1]).toMatchObject({ charged: 150000, paid: 0, remaining: 150000 });
  });

  it('ay toplamı ve tahsilat oranı', () => {
    expect(m.monthTotals[0]).toEqual({ charged: 300000, paid: 150000, rate: 50 });
    expect(m.monthTotals[5]).toEqual({ charged: 0, paid: 0, rate: null });
    expect(m.totals).toEqual({ charged: 500000, paid: 250000, remaining: 250000, rate: 50 });
  });
});

describe('buildMatrixHtml (RP-04)', () => {
  const m = buildDuesMatrix({
    units: [...units, { id: 'u3', ad: '<b>3</b>', residents: '' }],
    charges: [ch('u1', '2026-01', { odenen: 150000 }), ch('u2', '2026-01')],
    year: 2026,
    today: '2026-12-08',
  });
  const html = buildMatrixHtml({
    building: { ad: 'Lale Apartmanı', adres: null },
    matrix: m,
    generatedAt: new Date('2026-12-08T10:00:00'),
  });

  it('yatay A4 ve gizlilik uyarısı', () => {
    expect(html).toContain('A4 landscape');
    expect(html).toContain('kişisel veri içerir');
  });

  it('durumlar renk + işaretle yazılır (siyah-beyaz baskıda da okunur)', () => {
    expect(html).toContain('class="cell odendi"');
    expect(html).toContain('class="cell gecikti"');
    expect(html).toContain('✓');
    expect(html).toContain('✕');
    expect(html).toContain('Ödendi');
    expect(html).toContain('Gecikti');
  });

  it('daire ve sakin adlarını gösterir, metni kaçışlar', () => {
    expect(html).toContain('Ali Çelik');
    expect(html).toContain('&lt;b&gt;3&lt;/b&gt;');
    expect(html).not.toContain('<b>3</b>');
  });

  it('ay başlıkları ve yıl', () => {
    expect(html).toContain('Oca');
    expect(html).toContain('Ara');
    expect(html).toContain('2026');
  });
});
