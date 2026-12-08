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

/** DY-02: okunmamış duyuru sayısı (sekme rozeti). Kendi yazdıkları sayılmaz. */
export function useUnreadAnnouncements(buildingId: string | undefined, userId: string | null) {
  return useQuery({
    queryKey: ['announcements', buildingId, 'unread', userId],
    enabled: !!buildingId && !!userId,
    queryFn: async (): Promise<string[]> => {
      const [anns, reads, blocks] = await Promise.all([
        supabase
          .from('announcements')
          .select('id, yazar')
          .eq('building_id', buildingId!)
          .is('kaldirildi_at', null)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase.from('announcement_reads').select('announcement_id').eq('user_id', userId!),
        supabase.from('blocks').select('blocked').eq('blocker', userId!),
      ]);
      if (anns.error) throw anns.error;
      if (reads.error) throw reads.error;
      const read = new Set(reads.data.map((r) => r.announcement_id));
      const hidden = new Set((blocks.data ?? []).map((b) => b.blocked));
      return anns.data
        .filter((a) => a.yazar !== userId && !read.has(a.id) && !(a.yazar && hidden.has(a.yazar)))
        .map((a) => a.id);
    },
  });
}

/** DY-02: ekranda görülen duyuruları okundu işaretle (tekrar işaretleme yok sayılır). */
export function useMarkAnnouncementsRead(buildingId: string | undefined, userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length || !userId) return;
      const { error } = await supabase.from('announcement_reads').upsert(
        ids.map((announcement_id) => ({ announcement_id, user_id: userId })),
        { onConflict: 'announcement_id,user_id', ignoreDuplicates: true },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements', buildingId, 'unread'] }),
  });
}

/**
 * DY-02 (yönetim): duyuru başına okuyan kişi sayısı ve olası okuyucu sayısı.
 * Olası okuyucu: tüm apartmana gidenlerde yazar hariç aktif üyeler; hedeflilerde o dairelerin aktif sakinleri.
 */
export function useReadStats(buildingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['announcements', buildingId, 'read-stats'],
    enabled: !!buildingId && enabled,
    queryFn: async () => {
      const [reads, members, occ] = await Promise.all([
        supabase
          .from('announcement_reads')
          .select('announcement_id, announcement:announcements!inner(building_id)')
          .eq('announcement.building_id', buildingId!),
        supabase
          .from('memberships')
          .select('user_id')
          .eq('building_id', buildingId!)
          .eq('aktif', true),
        supabase
          .from('occupancies')
          .select('unit_id, user_id')
          .eq('building_id', buildingId!)
          .is('bitis', null)
          .not('user_id', 'is', null),
      ]);
      for (const r of [reads, members, occ]) if (r.error) throw r.error;
      const counts = new Map<string, number>();
      for (const r of reads.data ?? [])
        counts.set(r.announcement_id, (counts.get(r.announcement_id) ?? 0) + 1);
      const memberIds = (members.data ?? []).map((m) => m.user_id);
      const occupants = occ.data ?? [];
      return {
        readCount: (id: string) => counts.get(id) ?? 0,
        audience: (a: Pick<Tables<'announcements'>, 'yazar' | 'hedef_unit_ids'>) => {
          const ids = a.hedef_unit_ids?.length
            ? occupants.filter((o) => a.hedef_unit_ids!.includes(o.unit_id)).map((o) => o.user_id)
            : memberIds;
          return new Set(ids.filter((u) => u && u !== a.yazar)).size;
        },
      };
    },
  });
}

/** DY-03: engellediğim kişiler (duyuruları bana gösterilmez). */
export function useBlocks(userId: string | null) {
  return useQuery({
    queryKey: ['blocks', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blocks')
        .select('blocked, profile:profiles!blocks_blocked_fkey(ad, soyad)')
        .eq('blocker', userId!);
      if (error) throw error;
      return data;
    },
  });
}

function useInvalidateAnnouncements() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['announcements'] }),
      qc.invalidateQueries({ queryKey: ['blocks'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
}

/** DY-03: "Uygunsuz içerik bildir" — yönetim şikâyeti görür. */
export function useReportAnnouncement(userId: string | null) {
  return useMutation({
    mutationFn: async (v: { announcementId: string; buildingId: string; neden: string }) => {
      const { error } = await supabase.from('reports').insert({
        announcement_id: v.announcementId,
        building_id: v.buildingId,
        reporter: userId!,
        neden: v.neden.slice(0, 500),
      });
      // aynı duyuruyu ikinci kez bildirmek hata değildir
      if (error && error.code !== '23505') throw error;
    },
  });
}

/** DY-03: "Bu kişinin duyurularını gizle" / geri al. */
export function useBlockUser(userId: string | null) {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: async (v: { blocked: string; block: boolean }) => {
      const { error } = v.block
        ? await supabase.from('blocks').insert({ blocker: userId!, blocked: v.blocked })
        : await supabase.from('blocks').delete().eq('blocker', userId!).eq('blocked', v.blocked);
      if (error && error.code !== '23505') throw error;
    },
    onSuccess: invalidate,
  });
}

/** DY-03: yönetim (ya da yazar) duyuruyu kaldırır; kayıt silinmez, gizlenir. */
export function useRemoveAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('announcements')
        .update({ kaldirildi_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

/** Yönetim için duyuru başına şikâyet sayısı. */
export function useReportCounts(buildingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['announcements', buildingId, 'reports'],
    enabled: !!buildingId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reports')
        .select('announcement_id')
        .eq('building_id', buildingId!);
      if (error) throw error;
      const m = new Map<string, number>();
      for (const r of data) m.set(r.announcement_id, (m.get(r.announcement_id) ?? 0) + 1);
      return m;
    },
  });
}

/** DY-04 (yönetim): duyuru yetkisi olan sakinlerin kullanıcı kimlikleri. */
export function usePosters(buildingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['memberships', buildingId, 'posters'],
    enabled: !!buildingId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('memberships')
        .select('user_id')
        .eq('building_id', buildingId!)
        .eq('aktif', true)
        .eq('duyuru_yetkisi', true);
      if (error) throw error;
      return new Set(data.map((m) => m.user_id));
    },
  });
}

/** DY-04: duyuru yetkisi ver / geri al. */
export function useSetPostPermission(buildingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { userId: string; allow: boolean }) => {
      const { error } = await supabase.rpc('set_post_permission', {
        p_building: buildingId,
        p_user: v.userId,
        p_allow: v.allow,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memberships'] }),
  });
}
