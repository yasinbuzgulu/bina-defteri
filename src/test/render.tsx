/**
 * Ekranı gerçek sağlayıcılar (tema, react-query, oturum, apartman, toast) ve
 * expo-router ile açar. Ağ istekleri bellek içi sahte arka uca gider.
 *
 *   const { backend } = await renderScreen('/odedim', { odedim: IPaid }, { db: residentDb() });
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ComponentType } from 'react';

import { ToastProvider } from '@/components';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { BuildingProvider } from '@/features/building/BuildingProvider';
import { supabase } from '@/lib/supabase';
import { ThemeProvider } from '@/theme';

import { setBackend } from './backend';
import {
  createFakeBackend,
  type Db,
  type FakeBackend,
  type FakeUser,
  type RpcHandler,
} from './fakeBackend';
import { USER } from './factories';

export type RenderScreenOptions = {
  db?: Db;
  user?: FakeUser | null;
  rpc?: Record<string, RpcHandler>;
};

function fakeJwt(sub: string): string {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: 4102444800 })}.imza`;
}

async function seedSession(user: FakeUser | null) {
  const key = (supabase.auth as any).storageKey as string;
  await AsyncStorage.clear();
  if (!user) return;
  await AsyncStorage.setItem(
    key,
    JSON.stringify({
      access_token: fakeJwt(user.id),
      refresh_token: 'yenileme',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: 4102444800,
      user: { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated' },
    }),
  );
}

const activeClients: QueryClient[] = [];

/** Testten sonra önbellekleri ve bekleyen işleri temizler (setupAfterEnv çağırır). */
export function cleanupScreens() {
  for (const c of activeClients.splice(0)) c.clear();
}

export async function renderScreen(
  initialUrl: string,
  routes: Record<string, ComponentType>,
  opts: RenderScreenOptions = {},
): Promise<{ backend: FakeBackend; router: Awaited<ReturnType<typeof renderRouter>> }> {
  const user = opts.user === undefined ? USER : opts.user;
  const backend = createFakeBackend({ db: opts.db, user, rpc: opts.rpc });
  setBackend(backend);
  await seedSession(user);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  activeClients.push(queryClient);

  function RootLayout() {
    return (
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BuildingProvider>
              <ToastProvider>
                <Stack />
              </ToastProvider>
            </BuildingProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    );
  }

  const router = await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl });
  // renderRouter kendi içinde jest.useFakeTimers() açıyor ve kapatmıyor. Ağ yanıtları ve
  // react-query bildirimleri (setTimeout) gerçek zaman ister: çizimden hemen sonra geri döneriz.
  // Sahte yanıtlar yalnız Promise kullandığı için çizim sırasında başlayan istekler de tamamlanır.
  jest.useRealTimers();
  return { backend, router };
}

/** Yükleme iskeleti bitene kadar bekler (metin görünene kadar). */
export async function findText(text: string | RegExp) {
  return waitFor(() => screen.getByText(text));
}
