import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';

export function useLiveAnnouncements(buildingId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!buildingId) return;
    const refresh = () => qc.invalidateQueries({ queryKey: ['announcements', buildingId] });
    const channel = supabase
      .channel(`duyurular:${buildingId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'announcements',
          filter: `building_id=eq.${buildingId}`,
        },
        refresh,
      )
      // Okunma tablosunda apartman sütunu yok; RLS yalnız görülebilen satırları iletir.
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'announcement_reads' },
        refresh,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [buildingId, qc]);
}
