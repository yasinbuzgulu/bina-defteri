import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase, type Tables } from '@/lib/supabase';

export function useAnnouncements(buildingId: string | undefined) {
  return useQuery({
    queryKey: ['announcements', buildingId],
    enabled: !!buildingId,
    queryFn: async (): Promise<Tables<'announcements'>[]> => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('building_id', buildingId!)
        .is('kaldirildi_at', null)
        .order('onemli', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
}

export type NewAnnouncement = {
  baslik: string;
  metin: string;
  onemli: boolean;
  hedefUnitIds: string[] | null;
  foto: { uri: string; mimeType?: string | null } | null;
};

/** DY-01: duyuru yayınla. Yazar adı, hedef doğrulaması ve "önemli" yetkisi sunucuda (migration 008). */
export function usePublishAnnouncement(buildingId: string, userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: NewAnnouncement) => {
      let foto_url: string | null = null;
      if (v.foto) {
        const res = await fetch(v.foto.uri);
        const body = await res.arrayBuffer();
        const type = v.foto.mimeType ?? 'image/jpeg';
        const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
        foto_url = `${buildingId}/${Date.now()}.${ext}`;
        const up = await supabase.storage
          .from('announcements')
          .upload(foto_url, body, { contentType: type });
        if (up.error) throw up.error;
      }
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          building_id: buildingId,
          yazar: userId,
          baslik: v.baslik,
          metin: v.metin,
          onemli: v.onemli,
          hedef_unit_ids: v.hedefUnitIds,
          foto_url,
        })
        .select('id')
        .single();
      if (error) throw error;
      // Push başarısız olsa da duyuru yayınlanmıştır; sessizce devam.
      await supabase.functions
        .invoke('send-push', { body: { announcement_id: data.id } })
        .catch(() => undefined);
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['announcements', buildingId] }),
        qc.invalidateQueries({ queryKey: ['dashboard', buildingId] }),
      ]),
  });
}

/** Duyuru fotoğrafı için 1 saatlik imzalı bağlantı (özel bucket). */
export function useAnnouncementPhoto(path: string | null) {
  return useQuery({
    queryKey: ['announcement-photo', path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from('announcements')
        .createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}
