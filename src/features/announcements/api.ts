import { useQuery } from '@tanstack/react-query';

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
