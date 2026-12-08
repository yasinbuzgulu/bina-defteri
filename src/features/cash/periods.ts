import { isValidPeriod, periodOf, type Period } from '@/lib/date';

type OpenCharge = {
  donem: string | null;
  son_odeme: string | null;
  kalan: number | null;
};

export type OpenPeriod = { donem: Period; kalan: number };

/** DK-02: açık kalemleri aya göre toplar (kuruş). Dönemi olmayan ek borç son ödeme ayına düşer. */
export function openPeriods(charges: OpenCharge[]): OpenPeriod[] {
  const map = new Map<Period, number>();
  for (const c of charges) {
    const kalan = c.kalan ?? 0;
    if (kalan <= 0) continue;
    const donem =
      c.donem && isValidPeriod(c.donem) ? c.donem : c.son_odeme ? periodOf(c.son_odeme) : null;
    if (!donem) continue;
    map.set(donem, (map.get(donem) ?? 0) + kalan);
  }
  return [...map.entries()]
    .map(([donem, kalan]) => ({ donem, kalan }))
    .sort((a, b) => (a.donem < b.donem ? -1 : 1));
}

/** Seçili ayların kalan toplamı (kuruş, tam sayı). */
export function selectedTotal(periods: OpenPeriod[], selected: Period[]): number {
  const set = new Set(selected);
  return periods.filter((p) => set.has(p.donem)).reduce((s, p) => s + p.kalan, 0);
}
