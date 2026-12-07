import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

/** AD-01: dönemin aidatını tüm dairelere yazar (aynı dönem ikinci kez oluşturulamaz). */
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
