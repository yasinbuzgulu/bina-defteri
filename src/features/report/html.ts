/**
 * RP-01 / RP-03: aylık rapor HTML'i (expo-print ile PDF'e çevrilir). Saf fonksiyon; testleri __tests__ altında.
 * "Paylaşım" türü kişisel veri içermez (kim borçlu yazılmaz); "yönetici" türü daire daire döküm içerir.
 */
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';
import { formatMoney } from '@/lib/money';

import {
  bar,
  emptyNote,
  escapeHtml,
  kpiRow,
  money,
  pct,
  pdfFileName,
  reportShell,
  section,
} from './layout';

export { escapeHtml } from './layout';

export type ReportKind = 'paylasim' | 'yonetici';

export type ReportUnitRow = {
  unit: string;
  residents: string;
  /** Bu ay yazılan borç (kuruş) */
  charged: number;
  /** Bu ayın borcundan ödenen (kuruş) */
  paid: number;
  /** Dairenin toplam güncel borcu (kuruş) */
  totalDebt: number;
};

export type ReportInput = {
  kind: ReportKind;
  building: { ad: string; adres?: string | null };
  donem: string;
  cash: {
    gelir: number;
    gider: number;
    bakiye: number;
    aidat_beklenen: number;
    kategoriler: { kategori: keyof typeof tr.cash.category; tutar: number }[];
  };
  expenses: {
    tarih: string;
    aciklama: string | null;
    kategori: keyof typeof tr.cash.category;
    tutar: number;
  }[];
  dues: { expected: number; collected: number; paidUnits: number; unitCount: number };
  units?: ReportUnitRow[];
  generatedAt: Date;
};

export function reportFileName(buildingAd: string, donem: string, kind: ReportKind): string {
  return pdfFileName(
    buildingAd,
    formatPeriod(donem),
    kind === 'yonetici' ? 'yonetici-raporu' : 'rapor',
  );
}

function unitStatusPill(u: ReportUnitRow): string {
  const t = tr.report.cell;
  if (u.charged === 0) return `<span class="pill muted">–</span>`;
  if (u.paid >= u.charged) return `<span class="pill green">✓ ${t.odendi}</span>`;
  if (u.paid > 0) return `<span class="pill amber">½ ${t.kismi}</span>`;
  return `<span class="pill red">✕ ${t.odenmedi}</span>`;
}

export function buildReportHtml(r: ReportInput): string {
  const t = tr.report;
  const net = r.cash.gelir - r.cash.gider;
  const duesPct = pct(r.dues.collected, r.dues.expected);

  const dues =
    r.dues.expected > 0
      ? `<div class="grid2" style="align-items:center">
        <div>
          <div class="kpi-value">${money(r.dues.collected, false)} <span class="muted" style="font-size:10pt;font-weight:500">/ ${money(r.dues.expected, false)}</span></div>
          <div class="muted">${escapeHtml(t.unitsPaid(r.dues.paidUnits, r.dues.unitCount))}</div>
        </div>
        <div>${bar(duesPct, duesPct >= 90 ? 'green' : duesPct >= 60 ? 'amber' : 'red')}<div class="muted" style="margin-top:4px">%${duesPct} ${escapeHtml(t.collected)}</div></div>
      </div>`
      : emptyNote(t.noDues);

  const cats = r.cash.kategoriler.length
    ? `<table><tbody>${r.cash.kategoriler
        .map(
          (k) => `<tr>
        <td style="width:26%">${escapeHtml(tr.cash.category[k.kategori])}</td>
        <td>${bar(pct(k.tutar, r.cash.gider))}</td>
        <td class="num muted" style="width:9%">%${pct(k.tutar, r.cash.gider)}</td>
        <td class="num" style="width:22%">${money(k.tutar)}</td>
      </tr>`,
        )
        .join('')}</tbody></table>`
    : emptyNote(t.noExpenses);

  const exps = r.expenses.length
    ? `<table><thead><tr><th>${t.colDate}</th><th>${t.colDesc}</th><th>${t.colCategory}</th><th class="num">${t.colAmount}</th></tr></thead>
      <tbody>${r.expenses
        .map(
          (e) => `<tr>
        <td class="nowrap">${escapeHtml(formatDate(e.tarih))}</td>
        <td>${escapeHtml(e.aciklama || tr.cash.category[e.kategori])}</td>
        <td><span class="pill muted">${escapeHtml(tr.cash.category[e.kategori])}</span></td>
        <td class="num">${money(e.tutar)}</td>
      </tr>`,
        )
        .join('')}</tbody>
      <tfoot><tr><td colspan="3">${escapeHtml(t.total)}</td><td class="num">${money(r.cash.gider)}</td></tr></tfoot></table>`
    : emptyNote(t.noExpenses);

  const unitTable =
    r.kind === 'yonetici' && r.units
      ? section(
          t.unitsTitle,
          `<table>
        <thead><tr><th>${t.colUnit}</th><th>${t.colResident}</th><th>${t.colStatus}</th><th class="num">${t.colCharged}</th><th class="num">${t.colPaid}</th><th class="num">${t.colDebt}</th></tr></thead>
        <tbody>${r.units
          .map(
            (u) => `<tr>
          <td class="strong">${escapeHtml(u.unit)}</td>
          <td>${escapeHtml(u.residents || t.noResident)}</td>
          <td>${unitStatusPill(u)}</td>
          <td class="num">${money(u.charged)}</td>
          <td class="num">${money(u.paid)}</td>
          <td class="num ${u.totalDebt > 0 ? 'red strong' : 'green'}">${u.totalDebt > 0 ? money(u.totalDebt) : t.noDebt}</td>
        </tr>`,
          )
          .join('')}</tbody>
      </table>`,
        )
      : '';

  const body = `
  ${kpiRow([
    { label: t.balance, value: money(r.cash.bakiye) },
    { label: t.income, value: money(r.cash.gelir), tone: 'green' },
    { label: t.expense, value: money(r.cash.gider) },
  ])}
  <div class="muted">${escapeHtml(net >= 0 ? tr.cash.netPlus(formatMoney(net)) : tr.cash.netMinus(formatMoney(-net)))}</div>
  ${section(t.duesTitle(formatPeriod(r.donem)), dues)}
  ${section(t.categoriesTitle, cats)}
  ${section(t.expensesTitle, exps)}
  ${unitTable}`;

  return reportShell({
    docType: r.kind === 'yonetici' ? t.titleManager : t.title,
    building: r.building,
    period: formatPeriod(r.donem),
    body,
    generatedAt: r.generatedAt,
    confidential: r.kind === 'yonetici',
  });
}
