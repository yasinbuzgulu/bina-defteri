import { useQuery } from '@tanstack/react-query';

import { currentPeriod } from '@/lib/date';
import { supabase, type Tables, type Views } from '@/lib/supabase';

export type ManagerDashboard = {
  donem: string;
  hasDuesRun: boolean;
  expected: number;
  collected: number;
  unitCount: number;
  paidUnits: number;
  lateUnits: number;
  pendingPayments: number;
  lastAnnouncement: Tables<'announcements'> | null;
  /** Daire sırasına göre bu ayın aidat durumu (daire şeridi için). */
  unitStatuses: ('paid' | 'partial' | 'open')[];
  /** Kasa bakiyesi (kuruş); okunamazsa null. */
  cashBalance: number | null;
  /** Bu ay kasaya giren / çıkan (kuruş). */
  monthIn: number;
  monthOut: number;
};

export function useManagerDashboard(buildingId: string | undefined) {
  return useQuery({
    queryKey: ['dashboard', buildingId, 'manager'],
    enabled: !!buildingId,
    queryFn: async (): Promise<ManagerDashboard> => {
      const donem = currentPeriod();
      const [charges, run, balances, pending, ann, units, cash] = await Promise.all([
        supabase
          .from('charge_balances')
          .select('unit_id, tutar, odenen, kalan')
          .eq('building_id', buildingId!)
          .eq('donem', donem)
          .eq('tip', 'aidat')
          .is('iptal_at', null),
        supabase
          .from('charge_runs')
          .select('donem')
          .eq('building_id', buildingId!)
          .eq('donem', donem)
          .maybeSingle(),
        supabase
          .from('unit_balances')
          .select('unit_id, gecikmis')
          .eq('building_id', buildingId!)
          .gt('gecikmis', 0),
        supabase
          .from('payments')
          .select('id', { count: 'exact', head: true })
          .eq('building_id', buildingId!)
          .eq('durum', 'onay_bekliyor'),
        supabase
          .from('announcements')
          .select('*')
          .eq('building_id', buildingId!)
          .is('kaldirildi_at', null)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('units')
          .select('id')
          .eq('building_id', buildingId!)
          .order('sira')
          .order('ad'),
        supabase.rpc('cash_summary', { p_building: buildingId!, p_donem: donem }),
      ]);
      for (const r of [charges, balances, pending, ann, units]) if (r.error) throw r.error;
      const rows = charges.data ?? [];
      const byUnit = new Map(rows.map((c) => [c.unit_id, c]));
      const unitStatuses = (units.data ?? []).map((u) => {
        const c = byUnit.get(u.id);
        if (!c) return 'open' as const;
        if ((c.kalan ?? 0) === 0) return 'paid' as const;
        return (c.odenen ?? 0) > 0 ? ('partial' as const) : ('open' as const);
      });
      const cs = (cash.data ?? {}) as { bakiye?: unknown; gelir?: unknown; gider?: unknown };
      const bakiye = cs.bakiye;
      return {
        donem,
        hasDuesRun: !!run.data || rows.length > 0,
        expected: rows.reduce((s, c) => s + (c.tutar ?? 0), 0),
        collected: rows.reduce((s, c) => s + (c.odenen ?? 0), 0),
        unitCount: units.data?.length ?? 0,
        paidUnits: rows.filter((c) => (c.kalan ?? 0) === 0).length,
        lateUnits: balances.data?.length ?? 0,
        pendingPayments: pending.count ?? 0,
        lastAnnouncement: ann.data ?? null,
        unitStatuses,
        cashBalance: typeof bakiye === 'number' ? bakiye : null,
        monthIn: typeof cs.gelir === 'number' ? cs.gelir : 0,
        monthOut: typeof cs.gider === 'number' ? cs.gider : 0,
      };
    },
  });
}

export type ResidentHome = {
  occupancy: Tables<'occupancies'> & { unit: Tables<'units'> };
  balance: Views<'unit_balances'> | null;
  openCharges: Views<'charge_balances'>[];
  pendingPayments: Tables<'payments'>[];
  lastAnnouncement: Tables<'announcements'> | null;
};

/** Sakinin bu apartmandaki güncel dairesi, borcu ve açık kalemleri. */
export function useResidentHome(buildingId: string | undefined, userId: string | null) {
  return useQuery({
    queryKey: ['dashboard', buildingId, 'resident', userId],
    enabled: !!buildingId && !!userId,
    queryFn: async (): Promise<ResidentHome | null> => {
      const occ = await supabase
        .from('occupancies')
        .select('*, unit:units(*)')
        .eq('building_id', buildingId!)
        .eq('user_id', userId!)
        .is('bitis', null)
        .order('baslangic', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (occ.error) throw occ.error;
      if (!occ.data || !occ.data.unit) return null;
      const unitId = occ.data.unit_id;
      const [balance, charges, payments, ann, blocks] = await Promise.all([
        supabase.from('unit_balances').select('*').eq('unit_id', unitId).maybeSingle(),
        supabase
          .from('charge_balances')
          .select('*')
          .eq('unit_id', unitId)
          .is('iptal_at', null)
          .gt('kalan', 0)
          .order('son_odeme'),
        supabase.from('payments').select('*').eq('unit_id', unitId).eq('durum', 'onay_bekliyor'),
        supabase
          .from('announcements')
          .select('*')
          .eq('building_id', buildingId!)
          .is('kaldirildi_at', null)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase.from('blocks').select('blocked').eq('blocker', userId!),
      ]);
      if (charges.error) throw charges.error;
      const hidden = new Set((blocks.data ?? []).map((b) => b.blocked));
      const visible = (ann.data ?? []).filter((a) => !a.yazar || !hidden.has(a.yazar));
      return {
        occupancy: occ.data as ResidentHome['occupancy'],
        balance: balance.data ?? null,
        openCharges: charges.data ?? [],
        pendingPayments: payments.data ?? [],
        lastAnnouncement: visible[0] ?? null,
      };
    },
  });
}
