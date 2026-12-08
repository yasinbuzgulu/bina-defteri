/** Tarih ve dönem yardımcıları (tr-TR). Dönem biçimi: YYYY-MM. */

export type Period = string;

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;
const MONTHS_SHORT = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function isValidPeriod(p: string): boolean {
  const m = /^(\d{4})-(\d{2})$/.exec(p);
  if (!m) return false;
  const month = Number(m[2]);
  return month >= 1 && month <= 12;
}

function parsePeriod(p: Period): { y: number; m: number } {
  if (!isValidPeriod(p)) throw new Error(`Geçersiz dönem: ${p}`);
  const [y, m] = p.split('-').map(Number);
  return { y, m };
}

export function currentPeriod(now: Date = new Date()): Period {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

export function addMonths(p: Period, delta: number): Period {
  const { y, m } = parsePeriod(p);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function periodsBetween(from: Period, to: Period): Period[] {
  const out: Period[] = [];
  let cur = from;
  while (cur <= to) {
    out.push(cur);
    cur = addMonths(cur, 1);
  }
  return out;
}

export function formatPeriod(p: Period, opts: { short?: boolean } = {}): string {
  const { y, m } = parsePeriod(p);
  return `${(opts.short ? MONTHS_SHORT : MONTHS)[m - 1]} ${y}`;
}

/** "2026-12-08" ya da Date → yerel gün bileşenleri. ISO tarihleri saat dilimi kaydırmadan okunur. */
function toParts(input: string | Date): { y: number; m: number; d: number } {
  if (input instanceof Date) {
    return { y: input.getFullYear(), m: input.getMonth() + 1, d: input.getDate() };
  }
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (dateOnly) return { y: +dateOnly[1], m: +dateOnly[2], d: +dateOnly[3] };
  return toParts(new Date(input));
}

export function formatDate(input: string | Date): string {
  const { y, m, d } = toParts(input);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

export function formatDateLong(input: string | Date): string {
  const { y, m, d } = toParts(input);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function toISODate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function periodOf(isoDate: string): Period {
  return isoDate.slice(0, 7);
}

export function monthName(m: number): string {
  return MONTHS[m - 1];
}

/** Ay listesini kısa yazar: ["2026-11","2026-12","2027-01"] → "Kas, Ara 2026 · Oca 2027". */
export function formatPeriodList(periods: Period[]): string {
  const byYear = new Map<number, string[]>();
  for (const p of [...periods].sort()) {
    const { y, m } = parsePeriod(p);
    byYear.set(y, [...(byYear.get(y) ?? []), MONTHS_SHORT[m - 1]]);
  }
  return [...byYear.entries()].map(([y, ms]) => `${ms.join(', ')} ${y}`).join(' · ');
}
