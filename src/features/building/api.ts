import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase, type Tables } from '@/lib/supabase';

export function normalizeIban(input: string): string {
  return input.replace(/\s/g, '').toUpperCase();
}

export function isValidTrIban(input: string): boolean {
  return /^TR\d{24}$/.test(normalizeIban(input));
}

export function formatIban(input: string): string {
  return normalizeIban(input)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

export async function uploadLogo(
  buildingId: string,
  uri: string,
  mimeType?: string | null,
): Promise<string> {
  const res = await fetch(uri);
  const body = await res.arrayBuffer();
  const type = mimeType ?? 'image/jpeg';
  const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
  const path = `${buildingId}/logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('logos').upload(path, body, { contentType: type });
  if (error) throw error;
  return supabase.storage.from('logos').getPublicUrl(path).data.publicUrl;
}

export type NewBuilding = {
  ad: string;
  adres?: string;
  iban?: string;
  ibanAlici?: string;
  varsayilanAidat: number;
  sonOdemeGunu: number;
  logo?: { uri: string; mimeType?: string | null } | null;
};

export function useCreateBuilding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: NewBuilding) => {
      const { data: id, error } = await supabase.rpc('create_building', {
        p_ad: v.ad.trim(),
        p_adres: v.adres?.trim() || undefined,
        p_iban: v.iban ? normalizeIban(v.iban) : undefined,
        p_varsayilan_aidat: v.varsayilanAidat,
        p_son_odeme_gunu: v.sonOdemeGunu,
      });
      if (error) throw error;
      const patch: Partial<Tables<'buildings'>> = {};
      if (v.ibanAlici?.trim()) patch.iban_alici = v.ibanAlici.trim();
      let logoFailed = false;
      if (v.logo) {
        try {
          patch.logo_url = await uploadLogo(id, v.logo.uri, v.logo.mimeType);
        } catch {
          // Logo olmadan da apartman kurulmuş sayılır; kullanıcı ayarlardan tekrar yükler.
          logoFailed = true;
        }
      }
      if (Object.keys(patch).length) await supabase.from('buildings').update(patch).eq('id', id);
      return { id, logoFailed };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memberships'] }),
  });
}

export type BuildingPatch = Partial<
  Pick<
    Tables<'buildings'>,
    | 'ad'
    | 'adres'
    | 'logo_url'
    | 'varsayilan_aidat'
    | 'son_odeme_gunu'
    | 'iban'
    | 'iban_alici'
    | 'sakin_kasa_gorur'
    | 'hatirlatma_acik'
    | 'aylik_rapor_acik'
    | 'otomatik_aidat'
  >
>;

export function useUpdateBuilding(buildingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: BuildingPatch) => {
      const { error } = await supabase.from('buildings').update(patch).eq('id', buildingId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memberships'] }),
  });
}
