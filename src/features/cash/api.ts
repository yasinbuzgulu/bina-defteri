import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { z } from 'zod';

import { addMonths, currentPeriod, periodOf } from '@/lib/date';
import { supabase, type Tables } from '@/lib/supabase';

export function useCreateMonthlyCharges(buildingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (donem: string) => {
      const { data, error } = await supabase.rpc('create_monthly_charges', {
        p_building: buildingId,
        p_donem: donem,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['dashboard', buildingId] }),
        qc.invalidateQueries({ queryKey: ['units', buildingId] }),
        qc.invalidateQueries({ queryKey: ['unit'] }),
      ]),
  });
}

export type PendingPayment = Tables<'payments'> & { unit: { ad: string } | null };

export type CashSummary = {
  donem: string;
  monthIncome: number;
  monthExpense: number;
  balance: number;
  pending: PendingPayment[];
  recentExpenses: Tables<'expenses'>[];
};

export function useCashSummary(buildingId: string | undefined) {
  return useQuery({
    queryKey: ['dashboard', buildingId, 'cash'],
    enabled: !!buildingId,
    queryFn: async (): Promise<CashSummary> => {
      const donem = currentPeriod();
      const [payments, expenses, pending] = await Promise.all([
        supabase
          .from('payments')
          .select('tutar, tarih')
          .eq('building_id', buildingId!)
          .eq('durum', 'onaylandi'),
        supabase
          .from('expenses')
          .select('*')
          .eq('building_id', buildingId!)
          .is('iptal_at', null)
          .order('tarih', { ascending: false }),
        supabase
          .from('payments')
          .select('*, unit:units(ad)')
          .eq('building_id', buildingId!)
          .eq('durum', 'onay_bekliyor')
          .order('created_at'),
      ]);
      for (const r of [payments, expenses, pending]) if (r.error) throw r.error;
      const pays = payments.data ?? [];
      const exps = expenses.data ?? [];
      const income = pays.reduce((s, p) => s + p.tutar, 0);
      const spent = exps.reduce((s, e) => s + e.tutar, 0);
      return {
        donem,
        monthIncome: pays
          .filter((p) => periodOf(p.tarih) === donem)
          .reduce((s, p) => s + p.tutar, 0),
        monthExpense: exps
          .filter((e) => periodOf(e.tarih) === donem)
          .reduce((s, e) => s + e.tutar, 0),
        balance: income - spent,
        pending: (pending.data ?? []) as PendingPayment[],
        recentExpenses: exps.slice(0, 5),
      };
    },
  });
}

const monthSchema = z.object({
  donem: z.string(),
  gelir: z.number().int(),
  gider: z.number().int(),
  bakiye: z.number().int(),
  aidat_beklenen: z.number().int(),
  kategoriler: z.array(
    z.object({
      kategori: z.enum(['temizlik', 'elektrik', 'su', 'asansor', 'bahce', 'tamirat', 'diger']),
      tutar: z.number().int(),
    }),
  ),
});
export type CashMonth = z.infer<typeof monthSchema> & { expenses: Tables<'expenses'>[] | null };

export function useCashMonth(buildingId: string | undefined, donem: string, withExpenses: boolean) {
  return useQuery({
    queryKey: ['dashboard', buildingId, 'cash-month', donem, withExpenses],
    enabled: !!buildingId,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<CashMonth> => {
      const [summary, expenses] = await Promise.all([
        supabase.rpc('cash_summary', { p_building: buildingId!, p_donem: donem }),
        withExpenses
          ? supabase
              .from('expenses')
              .select('*')
              .eq('building_id', buildingId!)
              .is('iptal_at', null)
              .gte('tarih', `${donem}-01`)
              .lt('tarih', `${addMonths(donem, 1)}-01`)
              .order('tarih', { ascending: false })
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (summary.error) throw summary.error;
      if (expenses.error) throw expenses.error;
      return { ...monthSchema.parse(summary.data), expenses: expenses.data };
    },
  });
}

function useInvalidateMoney(buildingId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['dashboard', buildingId] }),
      qc.invalidateQueries({ queryKey: ['units', buildingId] }),
      qc.invalidateQueries({ queryKey: ['unit'] }),
    ]);
}

export function useApprovePayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase.rpc('approve_payment', { p_payment: paymentId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useRejectPayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: { paymentId: string; neden: string }) => {
      const { error } = await supabase.rpc('reject_payment', {
        p_payment: v.paymentId,
        p_neden: v.neden,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export type NewPayment = {
  unitId: string;
  tutar: number;
  yontem: 'nakit' | 'havale';
  tarih: string;
  odeyenOccupancy?: string;
  odeyenAd?: string;
  not?: string;
};

export function useRecordPayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: NewPayment) => {
      const { data, error } = await supabase.rpc('record_payment', {
        p_unit: v.unitId,
        p_tutar: v.tutar,
        p_yontem: v.yontem,
        p_tarih: v.tarih,
        p_odeyen_occupancy: v.odeyenOccupancy,
        p_odeyen_ad: v.odeyenAd,
        p_not: v.not,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useCancelPayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase.rpc('cancel_payment', { p_payment: paymentId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useUpdatePayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: {
      paymentId: string;
      tutar: number;
      tarih: string;
      yontem: 'nakit' | 'havale';
      not: string;
    }) => {
      const { error } = await supabase.rpc('update_payment', {
        p_payment: v.paymentId,
        p_tutar: v.tutar,
        p_tarih: v.tarih,
        p_yontem: v.yontem,
        p_not: v.not,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useRevertApproval(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase.rpc('revert_payment_approval', { p_payment: paymentId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

async function uploadReceipt(
  folder: string,
  uri: string,
  mimeType?: string | null,
): Promise<string> {
  const res = await fetch(uri);
  const body = await res.arrayBuffer();
  const type = mimeType ?? 'image/jpeg';
  const ext = type.includes('png') ? 'png' : type.includes('pdf') ? 'pdf' : 'jpg';
  const path = `${folder}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('receipts')
    .upload(path, body, { contentType: type });
  if (error) throw error;
  return path;
}

export async function receiptUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from('receipts').createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

export type NewExpense = {
  tutar: number;
  kategori: Tables<'expenses'>['kategori'];
  tarih: string;
  aciklama?: string;
  fis?: { uri: string; mimeType?: string | null } | null;
};

export function useAddExpense(buildingId: string, userId: string | null) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: NewExpense) => {
      const fis_url = v.fis
        ? await uploadReceipt(`${buildingId}/fis`, v.fis.uri, v.fis.mimeType)
        : null;
      const { error } = await supabase.from('expenses').insert({
        building_id: buildingId,
        tutar: v.tutar,
        kategori: v.kategori,
        tarih: v.tarih,
        aciklama: v.aciklama || null,
        fis_url,
        kaydeden: userId,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useCreateExtraCharge(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: {
      aciklama: string;
      tutar: number;
      sonOdeme: string;
      unitIds: string[] | null;
      esitBol: boolean;
    }) => {
      const { data, error } = await supabase.rpc('create_extra_charge', {
        p_building: buildingId,
        p_aciklama: v.aciklama,
        p_tutar: v.tutar,
        p_son_odeme: v.sonOdeme,
        p_unit_ids: v.unitIds ?? undefined,
        p_esit_bol: v.esitBol,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useSubmitPayment(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: {
      unitId: string;
      tutar: number;
      tarih: string;
      yontem: 'nakit' | 'havale';
      dekont?: { uri: string; mimeType?: string | null } | null;
      not?: string;
      donemler?: string[];
    }) => {
      const dekontPath = v.dekont
        ? await uploadReceipt(`${buildingId}/${v.unitId}`, v.dekont.uri, v.dekont.mimeType)
        : undefined;
      const { data, error } = await supabase.rpc('submit_payment', {
        p_unit: v.unitId,
        p_tutar: v.tutar,
        p_tarih: v.tarih,
        p_yontem: v.yontem,
        p_dekont_url: dekontPath,
        p_not: v.not,
        p_donemler: v.donemler?.length ? v.donemler : undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdatePaymentReceipt(buildingId: string) {
  const invalidate = useInvalidateMoney(buildingId);
  return useMutation({
    mutationFn: async (v: {
      paymentId: string;
      unitId: string;
      dekont: { uri: string; mimeType?: string | null };
    }) => {
      const path = await uploadReceipt(
        `${buildingId}/${v.unitId}`,
        v.dekont.uri,
        v.dekont.mimeType,
      );
      const { error } = await supabase.rpc('update_payment_receipt', {
        p_payment: v.paymentId,
        p_dekont_url: path,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
