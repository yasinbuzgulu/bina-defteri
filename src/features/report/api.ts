import { useQuery } from '@tanstack/react-query';

import { useCashMonth } from '@/features/cash/api';
import { activeOccupants, useUnits } from '@/features/units/api';
import { currentPeriod } from '@/lib/date';
import { supabase } from '@/lib/supabase';

import type { AnnualMonth } from './annual';

import type { ReportInput, ReportKind, ReportUnitRow } from './html';

/** RP-01: rapor için gereken veriler (kasa özeti, ayın giderleri, aidat; yönetici türünde daire dökümü). */
export function useReportData(
  building: { id: string; ad: string; adres: string | null } | null,
  donem: string,
  kind: ReportKind,
) {
  const cash = useCashMonth(building?.id, donem, true);
  const units = useUnits(building?.id);
  const charges = useQuery({
    queryKey: ['report', building?.id, 'charges', donem],
    enabled: !!building,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('charge_balances')
        .select('unit_id, tip, tutar, odenen, kalan')
        .eq('building_id', building!.id)
        .eq('donem', donem)
        .is('iptal_at', null);
      if (error) throw error;
      return data ?? [];
    },
  });

  const isPending = cash.isPending || units.isPending || charges.isPending;
  const error = cash.error ?? units.error ?? charges.error;

  let input: Omit<ReportInput, 'generatedAt'> | null = null;
  if (building && cash.data && units.data && charges.data) {
    const dues = charges.data.filter((c) => c.tip === 'aidat');
    const byUnit = new Map<string, { charged: number; paid: number }>();
    for (const c of charges.data) {
      if (!c.unit_id) continue;
      const cur = byUnit.get(c.unit_id) ?? { charged: 0, paid: 0 };
      cur.charged += c.tutar ?? 0;
      cur.paid += c.odenen ?? 0;
      byUnit.set(c.unit_id, cur);
    }
    const unitRows: ReportUnitRow[] = units.data.map((u) => ({
      unit: u.ad,
      residents: activeOccupants(u)
        .map((o) => `${o.ad} ${o.soyad}`.trim())
        .join(', '),
      charged: byUnit.get(u.id)?.charged ?? 0,
      paid: byUnit.get(u.id)?.paid ?? 0,
      totalDebt: u.balance?.borc ?? 0,
    }));
    input = {
      kind,
      building: { ad: building.ad, adres: building.adres },
      donem,
      cash: cash.data,
      expenses: cash.data.expenses ?? [],
      dues: {
        expected: dues.reduce((s, c) => s + (c.tutar ?? 0), 0),
        collected: dues.reduce((s, c) => s + (c.odenen ?? 0), 0),
        paidUnits: dues.filter((c) => (c.kalan ?? 0) === 0).length,
        unitCount: units.data.length,
      },
      // Paylaşım raporuna daire dökümü hiç girmez (yalnız yönetici türü).
      units: kind === 'yonetici' ? unitRows : undefined,
    };
  }
  return {
    input,
    isPending,
    error,
    refetch: () => Promise.all([cash.refetch(), units.refetch(), charges.refetch()]),
  };
}

/** RP-04 / RP-07: bir yılın tüm (iptal edilmemiş) borçları, ödenenleriyle. */
export function useYearCharges(buildingId: string | undefined, year: number) {
  return useQuery({
    queryKey: ['report', buildingId, 'year-charges', year],
    enabled: !!buildingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('charge_balances')
        .select('unit_id, donem, tip, tutar, odenen, kalan, son_odeme')
        .eq('building_id', buildingId!)
        .gte('donem', `${year}-01`)
        .lte('donem', `${year}-12`)
        .is('iptal_at', null);
      if (error) throw error;
      return (data ?? []).map((c) => ({
        unit_id: c.unit_id ?? '',
        donem: c.donem ?? '',
        tip: c.tip ?? 'aidat',
        tutar: c.tutar ?? 0,
        odenen: c.odenen ?? 0,
        kalan: c.kalan ?? 0,
        son_odeme: c.son_odeme ?? '',
      }));
    },
  });
}

/** RP-05: kalan borcu olan bütün kalemler. */
export function useOpenCharges(buildingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['report', buildingId, 'open-charges'],
    enabled: !!buildingId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('charge_balances')
        .select('unit_id, donem, kalan, son_odeme')
        .eq('building_id', buildingId!)
        .gt('kalan', 0)
        .is('iptal_at', null);
      if (error) throw error;
      return (data ?? []).map((c) => ({
        unit_id: c.unit_id ?? '',
        donem: c.donem ?? '',
        kalan: c.kalan ?? 0,
        son_odeme: c.son_odeme ?? '',
      }));
    },
  });
}

/** RP-07: yılın her ayı için kasa özeti (içinde bulunulan aya kadar). */
export function useYearCash(buildingId: string | undefined, year: number, enabled: boolean) {
  return useQuery({
    queryKey: ['report', buildingId, 'year-cash', year],
    enabled: !!buildingId && enabled,
    queryFn: async (): Promise<AnnualMonth[]> => {
      const last = currentPeriod();
      const months = Array.from(
        { length: 12 },
        (_, k) => `${year}-${String(k + 1).padStart(2, '0')}`,
      ).filter((d) => d <= last);
      const results = await Promise.all(
        months.map((d) => supabase.rpc('cash_summary', { p_building: buildingId!, p_donem: d })),
      );
      return results.map((r) => {
        if (r.error) throw r.error;
        return r.data as unknown as AnnualMonth;
      });
    },
  });
}

/** Rapor satırlarında sakin adları: "Ayşe Kaya, Ali Kaya". */
export function residentNames(u: Parameters<typeof activeOccupants>[0]): string {
  return activeOccupants(u)
    .map((o) => `${o.ad} ${o.soyad}`.trim())
    .join(', ');
}
