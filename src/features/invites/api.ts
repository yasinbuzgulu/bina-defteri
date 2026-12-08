import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { SITE_URL } from '@/lib/site';
import { supabase, type Enums } from '@/lib/supabase';

export const INVITE_CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;

/** Kullanıcının yazdığı kodu normalleştirir: boşluk/tire atılır, büyük harfe çevrilir. */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[\s-]/g, '').toLocaleUpperCase('en-US');
}

export function inviteLink(code: string): string {
  return `${SITE_URL}/davet/?kod=${code}`;
}

const previewSchema = z.object({
  kod: z.string(),
  apartman: z.string(),
  adres: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  daire: z.string(),
  ad: z.string().nullable().optional(),
  soyad: z.string().nullable().optional(),
  tip: z.enum(['ev_sahibi', 'kiraci']),
  durum: z.enum(['gecerli', 'iptal', 'kullanildi', 'suresi_doldu']),
});
export type InvitePreview = z.infer<typeof previewSchema>;

export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: ['invite-preview', code],
    enabled: !!code && INVITE_CODE_RE.test(code),
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('preview_invite', { p_kod: code! });
      if (error) throw error;
      return previewSchema.parse(data);
    },
  });
}

export function useAcceptInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('accept_invite', { p_kod: code });
      if (error) throw error;
      return z
        .object({ building_id: z.string(), unit_id: z.string(), occupancy_id: z.string() })
        .parse(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memberships'] }),
  });
}

export function useCreateInvite(buildingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: {
      unitId: string;
      ad: string;
      soyad: string;
      tip: Enums<'occupancy_type'>;
      occupancyId?: string;
    }) => {
      const { data, error } = await supabase.rpc('create_invite', {
        p_unit: v.unitId,
        p_ad: v.ad,
        p_soyad: v.soyad,
        p_tip: v.tip,
        p_occupancy: v.occupancyId,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['units', buildingId] }),
        qc.invalidateQueries({ queryKey: ['unit'] }),
      ]),
  });
}

export function useCancelInvite(buildingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { error } = await supabase.rpc('cancel_invite', { p_kod: code });
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['units', buildingId] }),
        qc.invalidateQueries({ queryKey: ['unit'] }),
      ]),
  });
}
