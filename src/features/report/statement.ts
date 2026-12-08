/**
 * RP-06: daire ekstresi — dairenin borç ve ödeme hareketleri, yürüyen bakiye.
 * Kişisel veri içerir; yalnız o dairenin sakiniyle bire bir paylaşılır.
 */
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';

import { emptyNote, escapeHtml, kpiRow, money, reportShell, section } from './layout';

export type StatementCharge = {
  donem: string;
  tip: string;
  aciklama: string | null;
  tutar: number;
  son_odeme: string;
  iptal_at: string | null;
};
export type StatementPayment = {
  tarih: string;
  tutar: number;
  yontem: string;
  durum: string;
};
export type StatementLine = {
  date: string;
  kind: 'charge' | 'payment';
  label: string;
  due?: string;
  debit: number;
  credit: number;
  balance: number;
  pending?: boolean;
};
export type Statement = { lines: StatementLine[]; charged: number; paid: number; balance: number };

export function buildStatement(i: {
  charges: StatementCharge[];
  payments: StatementPayment[];
}): Statement {
  const t = tr.report;
  type Raw = Omit<StatementLine, 'balance'> & { order: number };
  const raw: Raw[] = [
    ...i.charges
      .filter((c) => !c.iptal_at)
      .map((c) => ({
        date: `${c.donem}-01`,
        kind: 'charge' as const,
        label: c.tip === 'aidat' ? t.duesTitle(formatPeriod(c.donem)) : c.aciklama || t.extraCharge,
        due: c.son_odeme,
        debit: c.tutar,
        credit: 0,
        order: 0,
      })),
    ...i.payments
      .filter((p) => p.durum === 'onaylandi' || p.durum === 'onay_bekliyor')
      .map((p) => ({
        date: p.tarih,
        kind: 'payment' as const,
        label: t.paymentLabel(p.yontem === 'havale' ? t.methodTransfer : t.methodCash),
        debit: 0,
        credit: p.tutar,
        pending: p.durum === 'onay_bekliyor',
        order: 1,
      })),
  ].sort((a, b) => (a.date === b.date ? a.order - b.order : a.date < b.date ? -1 : 1));

  let balance = 0;
  const lines = raw.map(({ order: _order, ...l }) => {
    if (!l.pending) balance += l.debit - l.credit;
    return { ...l, balance };
  });
  const charged = lines.reduce((s, l) => s + l.debit, 0);
  const paid = lines.filter((l) => !l.pending).reduce((s, l) => s + l.credit, 0);
  return { lines, charged, paid, balance: charged - paid };
}

export function buildStatementHtml(i: {
  building: { ad: string; adres?: string | null };
  unit: { ad: string; residents: string };
  statement: Statement;
  generatedAt: Date;
}): string {
  const t = tr.report;
  const s = i.statement;
  const balanceCell = (b: number) =>
    b > 0
      ? `<span class="red">${money(b)}</span>`
      : b < 0
        ? `<span class="green">${money(-b)} ${escapeHtml(t.creditShort)}</span>`
        : `<span class="muted">${money(0)}</span>`;
  const table = s.lines.length
    ? `<table>
      <thead><tr>
        <th>${t.colDate}</th><th>${t.colDesc}</th><th class="num">${t.colDebit}</th>
        <th class="num">${t.colCredit}</th><th class="num">${t.colBalance}</th>
      </tr></thead>
      <tbody>${s.lines
        .map(
          (l) => `<tr>
        <td class="nowrap">${escapeHtml(formatDate(l.date))}</td>
        <td>${escapeHtml(l.label)}${l.due ? ` <span class="muted">· ${escapeHtml(t.dueOn(formatDate(l.due)))}</span>` : ''}${l.pending ? ` <span class="pill amber">${escapeHtml(t.pending)}</span>` : ''}</td>
        <td class="num">${l.debit ? money(l.debit) : ''}</td>
        <td class="num ${l.pending ? 'muted' : 'green'}">${l.credit ? money(l.credit) : ''}</td>
        <td class="num">${l.pending ? '' : balanceCell(l.balance)}</td>
      </tr>`,
        )
        .join('')}</tbody>
    </table>`
    : emptyNote(t.noMovements);

  const body = `
  <p class="strong" style="font-size:12pt;margin:12px 0 0">${escapeHtml(t.unitLabel(i.unit.ad))}${i.unit.residents ? ` · <span class="muted">${escapeHtml(i.unit.residents)}</span>` : ''}</p>
  ${kpiRow([
    { label: t.totalCharged, value: money(s.charged) },
    { label: t.totalPaid, value: money(s.paid), tone: 'green' },
    {
      label: s.balance >= 0 ? t.currentDebt : t.currentCredit,
      value: money(Math.abs(s.balance)),
      tone: s.balance > 0 ? 'red' : 'green',
    },
  ])}
  ${section(t.movements, table)}`;

  return reportShell({
    docType: t.types.ekstre.title,
    building: i.building,
    period: t.unitLabel(i.unit.ad),
    body,
    generatedAt: i.generatedAt,
    confidential: true,
    confidentialNote: t.statementNote,
  });
}
