import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase, type Enums, type Tables, type Views } from '@/lib/supabase';

export type Occupancy = Pick<
  Tables<'occupancies'>,
  'id' | 'ad' | 'soyad' | 'tip' | 'user_id' | 'baslangic' | 'bitis' | 'unit_id'
>;
export type Invite = Pick<
  Tables<'invites'>,
  | 'kod'
  | 'ad'
  | 'soyad'
  | 'tip'
  | 'iptal_at'
  | 'kullanildi_at'
  | 'son_gecerlilik'
  | 'occupancy_id'
  | 'created_at'
>;

export type UnitRow = Tables<'units'> & {
  occupancies: Occupancy[];
  invites: Invite[];
  balance: Views<'unit_balances'> | null;
};

export type UnitStatus = 'gecikti' | 'bekliyor' | 'odendi' | 'bos' | 'alacakli';

const OCC_COLS = 'id, ad, soyad, tip, user_id, baslangic, bitis, unit_id';
const INV_COLS =
  'kod, ad, soyad, tip, iptal_at, kullanildi_at, son_gecerlilik, occupancy_id, created_at';

/** "2" → "2. kat"; "Zemin" ve "1. kat" olduğu gibi kalır. */
export function formatFloor(kat: string | null | undefined): string | null {
  if (!kat?.trim()) return null;
  const k = kat.trim();
  if (/^-?\d+$/.test(k)) return `${k}. kat`;
  return k;
}

export function isInviteOpen(i: Invite, now = new Date()): boolean {
  return !i.iptal_at && !i.kullanildi_at && new Date(i.son_gecerlilik) > now;
}

export function activeOccupants(u: { occupancies: Occupancy[] }): Occupancy[] {
  return u.occupancies.filter((o) => !o.bitis);
}

/** Liste rozetinin durumu: gecikmiş borç > bekleyen borç > alacak > ödendi; sakini yoksa boş. */
export function unitStatus(u: UnitRow): UnitStatus {
  const b = u.balance;
  if ((b?.gecikmis ?? 0) > 0) return 'gecikti';
  if ((b?.borc ?? 0) > 0) return 'bekliyor';
  if (activeOccupants(u).length === 0) return 'bos';
  if ((b?.alacak ?? 0) > 0) return 'alacakli';
  return 'odendi';
}

export const unitKeys = {
  list: (buildingId: string) => ['units', buildingId] as const,
  detail: (unitId: string) => ['unit', unitId] as const,
};

export function useUnits(buildingId: string | undefined) {
  return useQuery({
    queryKey: unitKeys.list(buildingId ?? ''),
    enabled: !!buildingId,
    queryFn: async (): Promise<UnitRow[]> => {
      const [units, balances] = await Promise.all([
        supabase
          .from('units')
          .select(`*, occupancies(${OCC_COLS}), invites(${INV_COLS})`)
          .eq('building_id', buildingId!)
          .order('sira')
          .order('ad'),
        supabase.from('unit_balances').select('*').eq('building_id', buildingId!),
      ]);
      if (units.error) throw units.error;
      if (balances.error) throw balances.error;
      const byUnit = new Map(balances.data.map((b) => [b.unit_id, b]));
      return units.data.map((u) => ({ ...u, balance: byUnit.get(u.id) ?? null }));
    },
  });
}

export type LedgerEntry =
  | { kind: 'charge'; id: string; date: string; charge: Views<'charge_balances'> }
  | { kind: 'payment'; id: string; date: string; payment: Tables<'payments'> };

export type UnitDetail = UnitRow & {
  charges: Views<'charge_balances'>[];
  payments: Tables<'payments'>[];
};

export function useUnit(unitId: string | undefined) {
  return useQuery({
    queryKey: unitKeys.detail(unitId ?? ''),
    enabled: !!unitId,
    queryFn: async (): Promise<UnitDetail> => {
      const [unit, balance, charges, payments] = await Promise.all([
        supabase
          .from('units')
          .select(`*, occupancies(${OCC_COLS}), invites(${INV_COLS})`)
          .eq('id', unitId!)
          .single(),
        supabase.from('unit_balances').select('*').eq('unit_id', unitId!).maybeSingle(),
        supabase
          .from('charge_balances')
          .select('*')
          .eq('unit_id', unitId!)
          .order('son_odeme', { ascending: false }),
        supabase
          .from('payments')
          .select('*')
          .eq('unit_id', unitId!)
          .order('tarih', { ascending: false }),
      ]);
      if (unit.error) throw unit.error;
      if (charges.error) throw charges.error;
      if (payments.error) throw payments.error;
      return {
        ...unit.data,
        balance: balance.data ?? null,
        charges: charges.data,
        payments: payments.data,
      };
    },
  });
}

/** Borç ve ödemeleri tek zaman çizgisinde birleştirir (yeniden eskiye). */
export function buildLedger(d: Pick<UnitDetail, 'charges' | 'payments'>): LedgerEntry[] {
  const entries: LedgerEntry[] = [
    ...d.charges.map((c) => ({
      kind: 'charge' as const,
      id: c.id ?? '',
      date: c.son_odeme ?? '',
      charge: c,
    })),
    ...d.payments.map((p) => ({ kind: 'payment' as const, id: p.id, date: p.tarih, payment: p })),
  ];
  return entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function useInvalidateUnits(buildingId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['units', buildingId] }),
      qc.invalidateQueries({ queryKey: ['unit'] }),
      qc.invalidateQueries({ queryKey: ['dashboard', buildingId] }),
    ]);
}

export function useAddUnitsBulk(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (v: { from: number; to: number; prefix: string }) => {
      const { data, error } = await supabase.rpc('add_units_bulk', {
        p_building: buildingId,
        p_from: v.from,
        p_to: v.to,
        p_prefix: v.prefix,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useAddUnit(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (v: { ad: string; kat?: string; aidat?: number | null }) => {
      const { data, error } = await supabase.rpc('add_unit', {
        p_building: buildingId,
        p_ad: v.ad,
        p_kat: v.kat || undefined,
        p_aidat: v.aidat ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateUnit(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (v: {
      id: string;
      ad: string;
      kat: string | null;
      aidat_tutari: number | null;
    }) => {
      const { error } = await supabase
        .from('units')
        .update({ ad: v.ad, kat: v.kat, aidat_tutari: v.aidat_tutari })
        .eq('id', v.id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteUnit(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (unitId: string) => {
      const { error } = await supabase.rpc('delete_unit', { p_unit: unitId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useAddResident(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (v: {
      unitId: string;
      ad: string;
      soyad: string;
      tip: Enums<'occupancy_type'>;
      baslangic: string;
    }) => {
      const { data, error } = await supabase.rpc('add_resident', {
        p_unit: v.unitId,
        p_ad: v.ad,
        p_soyad: v.soyad,
        p_tip: v.tip,
        p_baslangic: v.baslangic,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useMoveOut(buildingId: string) {
  const invalidate = useInvalidateUnits(buildingId);
  return useMutation({
    mutationFn: async (v: { occupancyId: string; bitis: string }) => {
      const { error } = await supabase.rpc('move_out', {
        p_occupancy: v.occupancyId,
        p_bitis: v.bitis,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
