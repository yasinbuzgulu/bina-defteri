import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { supabase, type Enums, type Tables } from '@/lib/supabase';

export type Membership = Tables<'memberships'> & { building: Tables<'buildings'> };

type BuildingState = {
  memberships: Membership[] | undefined;
  isLoading: boolean;
  error: unknown;
  active: Membership | null;
  building: Tables<'buildings'> | null;
  role: Enums<'member_role'> | null;
  isManager: boolean;
  /** Duyuru yazabilir: yönetim ya da duyuru yetkisi verilmiş sakin (DY-04). */
  canPost: boolean;
  setActive: (buildingId: string) => void;
  refetch: () => Promise<unknown>;
};

const STORAGE_KEY = 'bina-defteri:aktif-apartman';
const BuildingContext = createContext<BuildingState | null>(null);

export function BuildingProvider({ children }: { children: ReactNode }) {
  const { userId, session } = useAuth();
  const [activeId, setActiveId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => setActiveId(v))
      .catch(() => setActiveId(null));
  }, []);

  const query = useQuery({
    queryKey: ['memberships', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('memberships')
        .select('*, building:buildings(*)')
        .eq('user_id', userId!)
        .eq('aktif', true)
        .order('created_at');
      if (error) throw error;
      return (data ?? []).filter((m) => m.building) as Membership[];
    },
  });

  const setActive = useCallback((id: string) => {
    setActiveId(id);
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => undefined);
  }, []);

  const value = useMemo<BuildingState>(() => {
    const list = query.data;
    const active = list?.find((m) => m.building_id === activeId) ?? list?.[0] ?? null;
    const role = active?.rol ?? null;
    return {
      memberships: list,
      isLoading: session === undefined || activeId === undefined || (!!userId && query.isPending),
      error: query.error,
      active,
      building: active?.building ?? null,
      role,
      isManager: role === 'yonetici' || role === 'yardimci',
      canPost: role === 'yonetici' || role === 'yardimci' || !!active?.duyuru_yetkisi,
      setActive,
      refetch: () => query.refetch(),
    };
  }, [query, activeId, userId, session, setActive]);

  return <BuildingContext.Provider value={value}>{children}</BuildingContext.Provider>;
}

export function useBuilding(): BuildingState {
  const ctx = useContext(BuildingContext);
  if (!ctx) throw new Error('useBuilding BuildingProvider içinde kullanılmalı');
  return ctx;
}

/** Aktif apartman kimliği; yalnız apartman seçiliyken render edilen ekranlarda kullanın. */
export function useBuildingId(): string {
  const { building } = useBuilding();
  return building?.id ?? '';
}
