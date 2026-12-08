import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

export const isSupabaseConfigured = Boolean(url && key);

// Testlerde: oturum kilidi ve otomatik yenileme zamanlayıcıları testler arasında askıda kalmasın.
const isTest = process.env.NODE_ENV === 'test';

export const supabase = createClient<Database>(
  url || 'https://placeholder.supabase.co',
  key || 'placeholder',
  {
    auth: {
      storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
      autoRefreshToken: !isTest,
      persistSession: true,
      detectSessionInUrl: false,
      ...(isTest
        ? { lock: <R>(_name: string, _timeout: number, fn: () => Promise<R>) => fn() }
        : {}),
    },
  },
);

// Uygulama ön plandayken token yenilensin, arka planda dursun.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export const DEMO_EMAIL = 'demo@binadefteri.app';
export const DEMO_CODE = '246810';

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type Views<T extends keyof Database['public']['Views']> =
  Database['public']['Views'][T]['Row'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
