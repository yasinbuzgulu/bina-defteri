import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { unregisterPushToken } from '@/features/push/push';
import { supabase, type Tables } from '@/lib/supabase';

type AuthState = {
  /** undefined: henüz yüklenmedi */
  session: Session | null | undefined;
  userId: string | null;
  email: string | null;
  profile: Tables<'profiles'> | null | undefined;
  profileComplete: boolean;
  refetchProfile: () => Promise<unknown>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const queryClient = useQueryClient();

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => mounted && setSession(data.session))
      .catch(() => mounted && setSession(null));
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  const userId = session?.user.id ?? null;

  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const value = useMemo<AuthState>(() => {
    const profile = userId
      ? profileQuery.isPending
        ? undefined
        : (profileQuery.data ?? null)
      : null;
    return {
      session,
      userId,
      email: session?.user.email ?? null,
      profile,
      profileComplete: !!profile && !!profile.ad.trim() && !!profile.kvkk_onay_at,
      refetchProfile: () => profileQuery.refetch(),
      signOut: async () => {
        await unregisterPushToken().catch(() => undefined);
        await supabase.auth.signOut();
      },
    };
  }, [session, userId, profileQuery]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider içinde kullanılmalı');
  return ctx;
}
