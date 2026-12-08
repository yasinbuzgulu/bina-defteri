/**
 * RP-03: tüm PDF raporlarının ortak düzeni (A4, marka şeridi, başlık, gizlilik uyarısı, alt bilgi).
 * Saf fonksiyonlar; kullanıcı metinleri her zaman `escapeHtml` ile kaçışlanır.
 */
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';
import { formatMoney } from '@/lib/money';

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Para (kaçışlanmış). */
export const money = (k: number, decimals = true) => escapeHtml(formatMoney(k, { decimals }));

/** Yalnız gösterim içindir (yüzde); para hesabında kullanılmaz. */
export const pct = (part: number, whole: number) =>
  whole > 0 ? Math.round((part * 100) / whole) : 0;

/** "Lale Apartmanı", "Aralık 2026", "rapor" → "lale-apartmani-aralik-2026-rapor.pdf" */
export function pdfFileName(...parts: string[]): string {
  const slug = parts
    .join(' ')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug}.pdf`;
}

export const periodLabel = (donem: string) => formatPeriod(donem);

export type Kpi = { label: string; value: string; tone?: 'green' | 'red' | 'muted'; sub?: string };

export function kpiRow(items: Kpi[]): string {
  return `<div class="kpis">${items
    .map(
      (k) => `<div class="kpi">
      <div class="kpi-label">${escapeHtml(k.label)}</div>
      <div class="kpi-value ${k.tone ?? ''}">${k.value}</div>
      ${k.sub ? `<div class="kpi-sub">${k.sub}</div>` : ''}
    </div>`,
    )
    .join('')}</div>`;
}

export function section(title: string, body: string, opts: { note?: string } = {}): string {
  return `<section>
    <h2>${escapeHtml(title)}</h2>
    ${opts.note ? `<p class="section-note">${opts.note}</p>` : ''}
    ${body}
  </section>`;
}

/** Yatay oran çubuğu (gösterim). */
export const bar = (percent: number, tone: 'ink' | 'green' | 'amber' | 'red' = 'ink') =>
  `<div class="track"><div class="fill ${tone}" style="width:${Math.max(0, Math.min(100, percent))}%"></div></div>`;

export const emptyNote = (text: string) => `<p class="empty">${escapeHtml(text)}</p>`;

const LOGO = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#1B355C"/><path d="M7 18V8.5L12 6l5 2.5V18" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 11h1.5M12.5 11H14M10 14h1.5M12.5 14H14" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><rect x="10.8" y="15.8" width="2.4" height="2.2" rx=".4" fill="#E89C34"/></svg>`;

export type ShellInput = {
  /** "Aylık rapor", "Aidat çizelgesi" ... */
  docType: string;
  building: { ad: string; adres?: string | null };
  /** "Kasım 2026", "2026", "Daire 4" ... */
  period: string;
  body: string;
  generatedAt: Date;
  /** Kişisel veri içerir: üstte uyarı şeridi. */
  confidential?: boolean;
  /** Gizli raporun kime gösterilebileceği (varsayılan: yalnız yönetim). */
  confidentialNote?: string;
  landscape?: boolean;
};

export function reportShell(r: ShellInput): string {
  const t = tr.report;
  return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(`${r.building.ad} · ${r.docType} · ${r.period}`)}</title>
<style>
  @page { size: A4 ${r.landscape ? 'landscape' : 'portrait'}; margin: 14mm 13mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; background: #fff; }
  body { font-family: -apple-system, "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #12243F; font-size: 10pt; line-height: 1.45; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .center { text-align: center; }
  .muted { color: #6E7A8C; } .strong { font-weight: 600; } .nowrap { white-space: nowrap; }
  .green { color: #1E7A4C; } .red { color: #B3261E; } .amber { color: #8F5400; }

  .brand { display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; border-bottom: 1px solid #ECE7DC; }
  .brand-left { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 10pt; letter-spacing: .01em; }
  .brand-right { font-size: 8.5pt; color: #6E7A8C; text-align: right; }
  .doctype { display: inline-block; font-size: 8pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #8F5400; background: #FCEFD9; border-radius: 99px; padding: 3px 9px; }

  .title { margin: 16px 0 4px; }
  .title h1 { font-size: 21pt; line-height: 1.15; margin: 6px 0 2px; letter-spacing: -.01em; }
  .title .meta { color: #4E5D73; font-size: 10pt; }

  .confidential { display: flex; gap: 8px; align-items: flex-start; margin: 12px 0 4px; padding: 9px 12px; border-radius: 10px; background: #FBE6E4; color: #8A1C15; font-size: 9pt; border: 1px solid #F3C9C5; }
  .confidential b { white-space: nowrap; }

  .kpis { display: flex; gap: 8px; margin: 14px 0 4px; }
  .kpi { flex: 1; border: 1px solid #ECE7DC; border-radius: 12px; padding: 10px 12px; background: #FAF8F4; }
  .kpi-label { font-size: 8.5pt; color: #4E5D73; }
  .kpi-value { font-size: 14.5pt; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .kpi-value.muted { color: #6E7A8C; }
  .kpi-sub { font-size: 8.5pt; color: #6E7A8C; margin-top: 2px; }

  section { margin-top: 18px; }
  h2 { font-size: 11.5pt; margin: 0 0 8px; padding-bottom: 5px; border-bottom: 2px solid #1B355C; display: inline-block; }
  .section-note { color: #6E7A8C; font-size: 9pt; margin: -2px 0 8px; }

  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th { text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: .04em; color: #6E7A8C; font-weight: 600; border-bottom: 1px solid #E3DCCF; padding: 6px 5px; }
  th.num { text-align: right; }
  td { padding: 6px 5px; border-bottom: 1px solid #F0EBE1; vertical-align: middle; }
  tbody tr:nth-child(even) td { background: #FCFBF8; }
  tfoot td { font-weight: 700; border-top: 1.5px solid #12243F; border-bottom: 0; background: #fff; }

  .track { height: 7px; background: #F3EFE7; border-radius: 99px; overflow: hidden; }
  .fill { height: 7px; border-radius: 99px; background: #1B355C; }
  .fill.green { background: #1E7A4C; } .fill.amber { background: #E89C34; } .fill.red { background: #B3261E; }

  .pill { display: inline-block; font-size: 8pt; font-weight: 600; border-radius: 99px; padding: 2px 8px; white-space: nowrap; }
  .pill.green { background: #E3F3EA; color: #1E7A4C; } .pill.red { background: #FBE6E4; color: #B3261E; }
  .pill.amber { background: #FCEFD9; color: #8F5400; } .pill.muted { background: #F3EFE7; color: #4E5D73; }

  .empty { color: #6E7A8C; font-size: 9.5pt; padding: 10px 12px; background: #FAF8F4; border-radius: 10px; }
  .grid2 { display: flex; gap: 18px; } .grid2 > * { flex: 1; min-width: 0; }

  footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #ECE7DC; font-size: 8pt; color: #6E7A8C; display: flex; justify-content: space-between; gap: 12px; }
  ${EXTRA_CSS}
</style></head>
<body>
  <div class="brand">
    <div class="brand-left">${LOGO}<span>Bina Defteri</span></div>
    <div class="brand-right">${escapeHtml(t.preparedOn(formatDate(r.generatedAt)))}</div>
  </div>

  <div class="title">
    <span class="doctype">${escapeHtml(r.docType)}</span>
    <h1>${escapeHtml(r.building.ad)}</h1>
    <div class="meta">${escapeHtml(r.period)}${r.building.adres ? ` · ${escapeHtml(r.building.adres)}` : ''}</div>
  </div>

  ${
    r.confidential
      ? `<div class="confidential"><b>${escapeHtml(t.confidentialTag)}</b><span>${escapeHtml(r.confidentialNote ?? t.confidentialNote)}</span></div>`
      : ''
  }

  ${r.body}

  <footer><span>${escapeHtml(t.footer(formatDate(r.generatedAt)))}</span><span>binadefteri</span></footer>
</body></html>`;
}

/** Çizelge hücreleri gibi rapora özgü stiller (tek yerde, tüm raporlarda aynı). */
const EXTRA_CSS = `
  .matrix { table-layout: fixed; }
  .matrix th, .matrix td { padding: 4px 3px; }
  .matrix th.m, .matrix td.m { width: 5.6%; text-align: center; }
  .matrix td.unit { font-weight: 700; width: 6%; }
  .matrix td.who { width: 19%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #4E5D73; }
  .matrix tbody tr:nth-child(even) td { background: #fff; }
  .cell { display: block; height: 22px; line-height: 22px; border-radius: 6px; font-size: 10pt; font-weight: 700; text-align: center; }
  .cell.odendi { background: #DDF1E5; color: #1E7A4C; }
  .cell.kismi { background: #FCEFD9; color: #8F5400; }
  .cell.gecikti { background: #FBE1DE; color: #B3261E; }
  .cell.bekliyor { background: #fff; color: #6E7A8C; border: 1px dashed #C9C1B2; line-height: 20px; }
  .cell.yok { color: #C9C1B2; font-weight: 400; }
  .legend { display: flex; flex-wrap: wrap; gap: 14px; margin: 10px 0 2px; font-size: 8.5pt; color: #4E5D73; align-items: center; }
  .legend .cell { display: inline-block; width: 20px; height: 16px; line-height: 16px; font-size: 8.5pt; vertical-align: middle; margin-right: 4px; }
  .legend .cell.bekliyor { line-height: 14px; }
  .rate { font-size: 8pt; font-weight: 600; color: #4E5D73; }
  .bars { display: flex; align-items: flex-end; gap: 6px; height: 120px; padding: 6px 0 0; border-bottom: 1px solid #E3DCCF; }
  .bars .col { flex: 1; display: flex; gap: 2px; align-items: flex-end; height: 100%; }
  .bars .b { flex: 1; border-radius: 3px 3px 0 0; min-height: 1px; }
  .bars .b.in { background: #1E7A4C; } .bars .b.out { background: #E89C34; }
  .bars-x { display: flex; gap: 6px; font-size: 7.5pt; color: #6E7A8C; margin-top: 3px; }
  .bars-x span { flex: 1; text-align: center; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin: 0 4px 0 10px; vertical-align: middle; }
  .dot.in { background: #1E7A4C; } .dot.out { background: #E89C34; }
`;
