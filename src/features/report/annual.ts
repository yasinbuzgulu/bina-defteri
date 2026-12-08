/**
 * RP-07: yıllık faaliyet raporu (genel kurul) — ay ay giren/çıkan/kasa, gider kategorileri,
 * aidat tahsilat oranı. Kişisel veri içermez; sakinlerle paylaşılabilir.
 */
import { tr } from '@/i18n/tr';
import { formatPeriod } from '@/lib/date';

import { bar, emptyNote, escapeHtml, kpiRow, money, pct, reportShell, section } from './layout';

type Category = keyof typeof tr.cash.category;

export type AnnualMonth = {
  donem: string;
  gelir: number;
  gider: number;
  /** Ay sonu kasa bakiyesi */
  bakiye: number;
  aidat_beklenen: number;
  kategoriler: { kategori: Category; tutar: number }[];
};
export type AnnualCharge = { donem: string; tip: string; tutar: number; odenen: number };

export type Annual = {
  months: (AnnualMonth & { rate: number | null })[];
  opening: number;
  closing: number;
  income: number;
  expense: number;
  categories: { kategori: Category; tutar: number }[];
  duesRate: number | null;
};

export function buildAnnual(months: AnnualMonth[], charges: AnnualCharge[]): Annual {
  const sorted = [...months].sort((a, b) => (a.donem < b.donem ? -1 : 1));
  const dues = charges.filter((c) => c.tip === 'aidat');
  const rateOf = (cs: AnnualCharge[]) => {
    const t = cs.reduce((s, c) => s + c.tutar, 0);
    return t > 0
      ? pct(
          cs.reduce((s, c) => s + Math.min(c.odenen, c.tutar), 0),
          t,
        )
      : null;
  };
  const cats = new Map<Category, number>();
  for (const m of sorted)
    for (const k of m.kategoriler) cats.set(k.kategori, (cats.get(k.kategori) ?? 0) + k.tutar);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return {
    months: sorted.map((m) => ({ ...m, rate: rateOf(dues.filter((c) => c.donem === m.donem)) })),
    opening: first ? first.bakiye - first.gelir + first.gider : 0,
    closing: last ? last.bakiye : 0,
    income: sorted.reduce((s, m) => s + m.gelir, 0),
    expense: sorted.reduce((s, m) => s + m.gider, 0),
    categories: [...cats.entries()]
      .map(([kategori, tutar]) => ({ kategori, tutar }))
      .sort((a, b) => b.tutar - a.tutar),
    duesRate: rateOf(dues),
  };
}

export function buildAnnualHtml(i: {
  building: { ad: string; adres?: string | null };
  year: number;
  annual: Annual;
  generatedAt: Date;
}): string {
  const t = tr.report;
  const a = i.annual;
  const net = a.income - a.expense;

  if (a.months.length === 0) {
    return reportShell({
      docType: t.types.yillik.title,
      building: i.building,
      period: String(i.year),
      body: emptyNote(t.noYearData),
      generatedAt: i.generatedAt,
    });
  }

  const peak = Math.max(1, ...a.months.flatMap((m) => [m.gelir, m.gider]));
  const h = (v: number) => Math.round((v * 100) / peak);
  const chart = `<div class="bars">${a.months
    .map(
      (m) =>
        `<div class="col"><div class="b in" style="height:${h(m.gelir)}%"></div><div class="b out" style="height:${h(m.gider)}%"></div></div>`,
    )
    .join('')}</div>
    <div class="bars-x">${a.months
      .map(
        (m) => `<span>${escapeHtml(formatPeriod(m.donem, { short: true }).split(' ')[0])}</span>`,
      )
      .join('')}</div>
    <div class="legend"><span><span class="dot in"></span>${escapeHtml(t.income)}</span><span><span class="dot out"></span>${escapeHtml(t.expense)}</span></div>`;

  const monthTable = `<table>
    <thead><tr><th>${t.colMonth}</th><th class="num">${t.income}</th><th class="num">${t.expense}</th>
      <th class="num">${t.colNet}</th><th class="num">${t.colMonthEnd}</th><th class="num">${t.colDuesRate}</th></tr></thead>
    <tbody>${a.months
      .map((m) => {
        const n = m.gelir - m.gider;
        return `<tr>
        <td class="strong">${escapeHtml(formatPeriod(m.donem).split(' ')[0])}</td>
        <td class="num">${money(m.gelir)}</td>
        <td class="num">${money(m.gider)}</td>
        <td class="num ${n >= 0 ? 'green' : 'red'}">${n >= 0 ? '+' : '−'}${money(Math.abs(n))}</td>
        <td class="num strong">${money(m.bakiye)}</td>
        <td class="num">${m.rate === null ? '–' : `%${m.rate}`}</td>
      </tr>`;
      })
      .join('')}</tbody>
    <tfoot><tr><td>${escapeHtml(t.total)}</td><td class="num">${money(a.income)}</td><td class="num">${money(a.expense)}</td>
      <td class="num">${net >= 0 ? '+' : '−'}${money(Math.abs(net))}</td><td class="num">${money(a.closing)}</td>
      <td class="num">${a.duesRate === null ? '–' : `%${a.duesRate}`}</td></tr></tfoot>
  </table>`;

  const catTable = a.categories.length
    ? `<table><tbody>${a.categories
        .map(
          (k) => `<tr>
        <td style="width:28%">${escapeHtml(tr.cash.category[k.kategori])}</td>
        <td>${bar(pct(k.tutar, a.expense))}</td>
        <td class="num muted" style="width:10%">%${pct(k.tutar, a.expense)}</td>
        <td class="num" style="width:22%">${money(k.tutar)}</td>
      </tr>`,
        )
        .join('')}</tbody></table>`
    : emptyNote(t.noExpensesYear);

  const body = `
  ${kpiRow([
    { label: t.openingBalance, value: money(a.opening), tone: 'muted' },
    { label: t.yearIncome, value: money(a.income), tone: 'green' },
    { label: t.yearExpense, value: money(a.expense) },
    { label: t.closingBalance, value: money(a.closing) },
  ])}
  ${section(t.incomeVsExpense, chart)}
  ${section(t.monthByMonth, monthTable)}
  <div class="grid2">
    ${section(t.categoriesTitle, catTable)}
    ${section(
      t.duesCollection,
      a.duesRate === null
        ? emptyNote(t.noDues)
        : `<div class="kpi-value">%${a.duesRate}</div>${bar(a.duesRate, a.duesRate >= 90 ? 'green' : a.duesRate >= 70 ? 'amber' : 'red')}<p class="section-note" style="margin-top:6px">${escapeHtml(t.duesCollectionNote)}</p>`,
    )}
  </div>`;

  return reportShell({
    docType: t.types.yillik.title,
    building: i.building,
    period: String(i.year),
    body,
    generatedAt: i.generatedAt,
  });
}
