/**
 * RP-01: aylık rapor HTML'i (expo-print ile PDF'e çevrilir). Saf fonksiyon; testleri __tests__ altında.
 * "Paylaşım" türü kişisel veri içermez (kim borçlu yazılmaz); "yönetici" türü daire daire döküm içerir.
 */
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';
import { formatMoney } from '@/lib/money';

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

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const m = (k: number, decimals = true) => escapeHtml(formatMoney(k, { decimals }));

export function reportFileName(buildingAd: string, donem: string, kind: ReportKind): string {
  const slug = `${buildingAd} ${formatPeriod(donem)}`
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug}-${kind === 'yonetici' ? 'yonetici-raporu' : 'rapor'}.pdf`;
}

export function buildReportHtml(r: ReportInput): string {
  const t = tr.report;
  const period = escapeHtml(formatPeriod(r.donem));
  const net = r.cash.gelir - r.cash.gider;
  // yüzdeler yalnız gösterim içindir; para hesabı değildir
  const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part * 100) / whole) : 0);
  const duesPct = pct(r.dues.collected, r.dues.expected);

  const cats = r.cash.kategoriler
    .map(
      (k) => `<tr>
        <td>${escapeHtml(tr.cash.category[k.kategori])}</td>
        <td class="bar"><div class="track"><div class="fill" style="width:${pct(k.tutar, r.cash.gider)}%"></div></div></td>
        <td class="num muted">%${pct(k.tutar, r.cash.gider)}</td>
        <td class="num">${m(k.tutar)}</td>
      </tr>`,
    )
    .join('');

  const exps = r.expenses
    .map(
      (e) => `<tr>
        <td class="nowrap">${escapeHtml(formatDate(e.tarih))}</td>
        <td>${escapeHtml(e.aciklama || tr.cash.category[e.kategori])}</td>
        <td class="muted">${escapeHtml(tr.cash.category[e.kategori])}</td>
        <td class="num">${m(e.tutar)}</td>
      </tr>`,
    )
    .join('');

  const unitTable =
    r.kind === 'yonetici' && r.units
      ? `<section>
      <h2>${t.unitsTitle}</h2>
      <p class="warn">${t.personalWarning}</p>
      <table>
        <thead><tr><th>${t.colUnit}</th><th>${t.colResident}</th><th class="num">${t.colCharged}</th><th class="num">${t.colPaid}</th><th class="num">${t.colDebt}</th></tr></thead>
        <tbody>${r.units
          .map(
            (u) => `<tr>
          <td class="strong">${escapeHtml(u.unit)}</td>
          <td>${escapeHtml(u.residents || t.noResident)}</td>
          <td class="num">${m(u.charged)}</td>
          <td class="num">${m(u.paid)}</td>
          <td class="num ${u.totalDebt > 0 ? 'red' : 'green'}">${u.totalDebt > 0 ? m(u.totalDebt) : t.noDebt}</td>
        </tr>`,
          )
          .join('')}</tbody>
      </table>
    </section>`
      : '';

  return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(r.building.ad)} · ${period}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif; color: #12243F; margin: 0; font-size: 11pt; line-height: 1.45; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .muted { color: #6E7A8C; } .strong { font-weight: 600; } .nowrap { white-space: nowrap; }
  .red { color: #B3261E; font-weight: 600; } .green { color: #1E7A4C; }
  header { background: linear-gradient(135deg, #1B355C, #24487A); color: #fff; border-radius: 14px; padding: 20px 22px; }
  header .eyebrow { font-size: 9pt; letter-spacing: .08em; text-transform: uppercase; opacity: .75; }
  header h1 { font-size: 20pt; margin: 4px 0 2px; }
  header .sub { opacity: .8; font-size: 10pt; }
  .kpis { display: flex; gap: 10px; margin: 14px 0 6px; }
  .kpi { flex: 1; background: #FAF8F4; border: 1px solid #ECE7DC; border-radius: 12px; padding: 12px 14px; }
  .kpi .label { font-size: 9pt; color: #4E5D73; }
  .kpi .value { font-size: 15pt; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
  .progress { height: 8px; background: #F3EFE7; border-radius: 99px; overflow: hidden; margin: 6px 0 4px; }
  .progress div { height: 8px; background: #1B355C; border-radius: 99px; }
  section { margin-top: 18px; page-break-inside: avoid; }
  h2 { font-size: 12.5pt; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 9pt; color: #4E5D73; font-weight: 600; border-bottom: 1px solid #E3DCCF; padding: 6px 4px; }
  td { padding: 6px 4px; border-bottom: 1px solid #F0EBE1; vertical-align: top; }
  td.bar { width: 45%; } .track { height: 8px; background: #F3EFE7; border-radius: 99px; overflow: hidden; margin-top: 5px; }
  .fill { height: 8px; background: #1B355C; border-radius: 99px; }
  .warn { background: #FCEFD9; color: #8F5400; border-radius: 8px; padding: 8px 10px; font-size: 9.5pt; }
  .empty { color: #6E7A8C; font-size: 10pt; }
  footer { margin-top: 22px; font-size: 8.5pt; color: #6E7A8C; border-top: 1px solid #ECE7DC; padding-top: 8px; }
</style></head>
<body>
  <header>
    <div class="eyebrow">${r.kind === 'yonetici' ? t.titleManager : t.title}</div>
    <h1>${escapeHtml(r.building.ad)}</h1>
    <div class="sub">${period}${r.building.adres ? ` · ${escapeHtml(r.building.adres)}` : ''}</div>
  </header>

  <div class="kpis">
    <div class="kpi"><div class="label">${t.balance}</div><div class="value">${m(r.cash.bakiye)}</div></div>
    <div class="kpi"><div class="label">${t.income}</div><div class="value green">${m(r.cash.gelir)}</div></div>
    <div class="kpi"><div class="label">${t.expense}</div><div class="value">${m(r.cash.gider)}</div></div>
  </div>
  <div class="muted">${escapeHtml(net >= 0 ? tr.cash.netPlus(formatMoney(net)) : tr.cash.netMinus(formatMoney(-net)))}</div>

  <section>
    <h2>${t.duesTitle(formatPeriod(r.donem))}</h2>
    ${
      r.dues.expected > 0
        ? `<div class="progress"><div style="width:${Math.min(100, duesPct)}%"></div></div>
    <div><span class="strong">${m(r.dues.collected, false)}</span> / ${m(r.dues.expected, false)} (%${duesPct}) · ${escapeHtml(t.unitsPaid(r.dues.paidUnits, r.dues.unitCount))}</div>`
        : `<p class="empty">${t.noDues}</p>`
    }
  </section>

  <section>
    <h2>${t.categoriesTitle}</h2>
    ${cats ? `<table><tbody>${cats}</tbody></table>` : `<p class="empty">${t.noExpenses}</p>`}
  </section>

  <section>
    <h2>${t.expensesTitle}</h2>
    ${
      exps
        ? `<table><thead><tr><th>${t.colDate}</th><th>${t.colDesc}</th><th>${t.colCategory}</th><th class="num">${t.colAmount}</th></tr></thead><tbody>${exps}</tbody></table>`
        : `<p class="empty">${t.noExpenses}</p>`
    }
  </section>

  ${unitTable}

  <footer>${escapeHtml(t.footer(formatDate(r.generatedAt)))}</footer>
</body></html>`;
}
