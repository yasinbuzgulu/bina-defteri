/**
 * RP-05: borçlu listesi — borcu olan daireler, açık dönemleri ve gecikmiş tutarları.
 * Kişisel veri içerir: yalnız yönetim içindir.
 */
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriodList } from '@/lib/date';

import { emptyNote, escapeHtml, kpiRow, money, reportShell, section } from './layout';

export type DebtCharge = { unit_id: string; donem: string; kalan: number; son_odeme: string };
export type DebtorRow = {
  unit: string;
  residents: string;
  periods: string[];
  oldestDue: string;
  overdue: number;
  total: number;
};

export function buildDebtors(i: {
  units: { id: string; ad: string; residents: string }[];
  charges: DebtCharge[];
  today: string;
}): DebtorRow[] {
  const rows: DebtorRow[] = [];
  for (const u of i.units) {
    const open = i.charges.filter((c) => c.unit_id === u.id && c.kalan > 0);
    if (open.length === 0) continue;
    rows.push({
      unit: u.ad,
      residents: u.residents,
      periods: [...new Set(open.map((c) => c.donem))].sort(),
      oldestDue: open.map((c) => c.son_odeme).sort()[0],
      overdue: open.filter((c) => c.son_odeme < i.today).reduce((s, c) => s + c.kalan, 0),
      total: open.reduce((s, c) => s + c.kalan, 0),
    });
  }
  return rows.sort((a, b) => b.total - a.total);
}

export function buildDebtorsHtml(i: {
  building: { ad: string; adres?: string | null };
  rows: DebtorRow[];
  generatedAt: Date;
}): string {
  const t = tr.report;
  const total = i.rows.reduce((s, r) => s + r.total, 0);
  const overdue = i.rows.reduce((s, r) => s + r.overdue, 0);
  const table = i.rows.length
    ? `<table>
      <thead><tr>
        <th>${t.colUnit}</th><th>${t.colResident}</th><th>${t.colPeriods}</th>
        <th>${t.colOldestDue}</th><th class="num">${t.colOverdue}</th><th class="num">${t.colDebt}</th>
      </tr></thead>
      <tbody>${i.rows
        .map(
          (r) => `<tr>
        <td class="strong">${escapeHtml(r.unit)}</td>
        <td>${escapeHtml(r.residents || t.noResident)}</td>
        <td>${escapeHtml(formatPeriodList(r.periods))} <span class="pill ${r.periods.length >= 3 ? 'red' : 'amber'}">${escapeHtml(t.monthsCount(r.periods.length))}</span></td>
        <td class="nowrap">${escapeHtml(formatDate(r.oldestDue))}</td>
        <td class="num ${r.overdue > 0 ? 'red' : 'muted'}">${r.overdue > 0 ? money(r.overdue) : '–'}</td>
        <td class="num strong">${money(r.total)}</td>
      </tr>`,
        )
        .join('')}</tbody>
      <tfoot><tr><td colspan="4">${escapeHtml(t.total)}</td><td class="num">${money(overdue)}</td><td class="num">${money(total)}</td></tr></tfoot>
    </table>`
    : emptyNote(t.noDebtors);

  const body = `
  ${kpiRow([
    { label: t.totalDebt, value: money(total), tone: total > 0 ? 'red' : 'green' },
    { label: t.colOverdue, value: money(overdue), tone: overdue > 0 ? 'red' : 'muted' },
    { label: t.debtorUnits, value: String(i.rows.length) },
  ])}
  ${section(t.types.borclular.title, table, { note: escapeHtml(t.debtorsNote) })}`;

  return reportShell({
    docType: t.types.borclular.title,
    building: i.building,
    period: t.asOf(formatDate(i.generatedAt)),
    body,
    generatedAt: i.generatedAt,
    confidential: true,
  });
}
