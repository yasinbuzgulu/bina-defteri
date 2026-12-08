/**
 * RP-04: yıllık aidat çizelgesi — satırda daireler, sütunda aylar; her hücre o ayın borcunun durumu.
 * Kişisel veri içerir (kimin ödemediği görünür): yalnız yönetim içindir.
 */
import { tr } from '@/i18n/tr';
import { formatPeriod } from '@/lib/date';

import { escapeHtml, kpiRow, money, pct, reportShell, section } from './layout';

export type MatrixCharge = {
  unit_id: string;
  donem: string;
  tip: string;
  tutar: number;
  odenen: number;
  son_odeme: string;
};
export type MatrixUnit = { id: string; ad: string; residents: string };

export type CellStatus = 'odendi' | 'kismi' | 'gecikti' | 'bekliyor' | 'yok';
export type MatrixCell = { status: CellStatus; tutar: number; odenen: number };
export type MatrixRow = {
  unit: string;
  residents: string;
  cells: MatrixCell[];
  charged: number;
  paid: number;
  remaining: number;
};
export type DuesMatrix = {
  year: number;
  months: string[];
  rows: MatrixRow[];
  monthTotals: { charged: number; paid: number; rate: number | null }[];
  totals: { charged: number; paid: number; remaining: number; rate: number | null };
};

/** Bir ayın (o daireye ait) borçlarından hücre durumu. `today`: YYYY-MM-DD. */
export function cellStatus(charges: MatrixCharge[], today: string): CellStatus {
  if (charges.length === 0) return 'yok';
  const tutar = charges.reduce((s, c) => s + c.tutar, 0);
  const odenen = charges.reduce((s, c) => s + c.odenen, 0);
  if (odenen >= tutar) return 'odendi';
  if (odenen > 0) return 'kismi';
  const firstDue = charges.map((c) => c.son_odeme).sort()[0];
  return firstDue < today ? 'gecikti' : 'bekliyor';
}

export function buildDuesMatrix(i: {
  units: MatrixUnit[];
  charges: MatrixCharge[];
  year: number;
  today: string;
}): DuesMatrix {
  const months = Array.from(
    { length: 12 },
    (_, k) => `${i.year}-${String(k + 1).padStart(2, '0')}`,
  );
  const inYear = i.charges.filter((c) => c.donem.startsWith(`${i.year}-`));
  const key = (u: string, d: string) => `${u}|${d}`;
  const byCell = new Map<string, MatrixCharge[]>();
  for (const c of inYear) {
    const k = key(c.unit_id, c.donem);
    byCell.set(k, [...(byCell.get(k) ?? []), c]);
  }
  const rows: MatrixRow[] = i.units.map((u) => {
    const cells = months.map((d) => {
      const cs = byCell.get(key(u.id, d)) ?? [];
      return {
        status: cellStatus(cs, i.today),
        tutar: cs.reduce((s, c) => s + c.tutar, 0),
        odenen: cs.reduce((s, c) => s + Math.min(c.odenen, c.tutar), 0),
      };
    });
    const charged = cells.reduce((s, c) => s + c.tutar, 0);
    const paid = cells.reduce((s, c) => s + c.odenen, 0);
    return { unit: u.ad, residents: u.residents, cells, charged, paid, remaining: charged - paid };
  });
  const monthTotals = months.map((_, k) => {
    const charged = rows.reduce((s, r) => s + r.cells[k].tutar, 0);
    const paid = rows.reduce((s, r) => s + r.cells[k].odenen, 0);
    return { charged, paid, rate: charged > 0 ? pct(paid, charged) : null };
  });
  const charged = rows.reduce((s, r) => s + r.charged, 0);
  const paid = rows.reduce((s, r) => s + r.paid, 0);
  return {
    year: i.year,
    months,
    rows,
    monthTotals,
    totals: {
      charged,
      paid,
      remaining: charged - paid,
      rate: charged > 0 ? pct(paid, charged) : null,
    },
  };
}

export const CELL_MARK: Record<CellStatus, string> = {
  odendi: '✓',
  kismi: '½',
  gecikti: '✕',
  bekliyor: '○',
  yok: '–',
};

const shortMonth = (d: string) => formatPeriod(d, { short: true }).split(' ')[0];

export function buildMatrixHtml(i: {
  building: { ad: string; adres?: string | null };
  matrix: DuesMatrix;
  generatedAt: Date;
}): string {
  const t = tr.report;
  const m = i.matrix;
  const legend = (['odendi', 'kismi', 'gecikti', 'bekliyor'] as const)
    .map(
      (s) => `<span><span class="cell ${s}">${CELL_MARK[s]}</span>${escapeHtml(t.cell[s])}</span>`,
    )
    .join('');
  const cell = (c: MatrixCell) => {
    const title =
      c.status === 'yok'
        ? ''
        : ` title="${escapeHtml(`${money(c.odenen, false)} / ${money(c.tutar, false)}`)}"`;
    return `<td class="m"><span class="cell ${c.status}"${title}>${CELL_MARK[c.status]}</span></td>`;
  };
  const rows = m.rows
    .map(
      (r) => `<tr>
      <td class="unit">${escapeHtml(r.unit)}</td>
      <td class="who">${escapeHtml(r.residents || t.noResident)}</td>
      ${r.cells.map(cell).join('')}
      <td class="num">${money(r.paid, false)}</td>
      <td class="num ${r.remaining > 0 ? 'red' : 'green'}">${r.remaining > 0 ? money(r.remaining, false) : '✓'}</td>
    </tr>`,
    )
    .join('');
  const foot = `<tr>
      <td colspan="2">${escapeHtml(t.collectionRate)}</td>
      ${m.monthTotals.map((x) => `<td class="m rate">${x.rate === null ? '–' : `%${x.rate}`}</td>`).join('')}
      <td class="num">${money(m.totals.paid, false)}</td>
      <td class="num">${money(m.totals.remaining, false)}</td>
    </tr>`;

  const body = `
  ${kpiRow([
    { label: t.yearCharged, value: money(m.totals.charged, false) },
    { label: t.yearCollected, value: money(m.totals.paid, false), tone: 'green' },
    {
      label: t.yearOutstanding,
      value: money(m.totals.remaining, false),
      tone: m.totals.remaining > 0 ? 'red' : 'green',
    },
    { label: t.collectionRate, value: m.totals.rate === null ? '–' : `%${m.totals.rate}` },
  ])}
  ${section(
    t.matrixTitle(m.year),
    `<div class="legend">${legend}</div>
    <table class="matrix">
      <thead><tr>
        <th>${t.colUnit}</th><th>${t.colResident}</th>
        ${m.months.map((d) => `<th class="m">${escapeHtml(shortMonth(d))}</th>`).join('')}
        <th class="num">${t.colPaid}</th><th class="num">${t.colRemaining}</th>
      </tr></thead>
      <tbody>${rows}</tbody>
      <tfoot>${foot}</tfoot>
    </table>`,
    { note: escapeHtml(t.matrixNote) },
  )}`;

  return reportShell({
    docType: t.types.cizelge.title,
    building: i.building,
    period: String(m.year),
    body,
    generatedAt: i.generatedAt,
    confidential: true,
    landscape: true,
  });
}
