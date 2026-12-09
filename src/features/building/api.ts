import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase, type Tables } from '@/lib/supabase';

/** IBAN'ı boşluksuz büyük harfe çevirir. */
export function normalizeIban(input: string): string {
  return input.replace(/\s/g, '').toUpperCase();
}

/** TR IBAN: TR + 24 rakam (toplam 26 karakter). */
export function isValidTrIban(input: string): boolean {
  return /^TR\d{24}$/.test(normalizeIban(input));
}

/** "TR12 0006 4000 ..." biçiminde 4'lü gruplar. */
export function formatIban(input: string): string {
  return normalizeIban(input)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

/** Seçilen görseli `logos/<building>/logo-<zaman>.<uzantı>` yoluna yükler ve herkese açık URL döner. */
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
          // Logo yüklenemese de apartman kurulmuş olur; kullanıcıya söylenir, ayarlardan tekrar dener.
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
