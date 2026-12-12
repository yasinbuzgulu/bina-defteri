import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import type { ComponentType } from 'react';

import { DialogHost, ToastProvider } from '@/components';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { BuildingProvider } from '@/features/building/BuildingProvider';
import { supabase } from '@/lib/supabase';
import { ThemeProvider } from '@/theme';

import { onTestCleanup, setBackend } from './backend';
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
  storage?: Record<string, string>;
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

export async function renderScreen(
  initialUrl: string,
  routes: Record<string, ComponentType>,
  opts: RenderScreenOptions = {},
): Promise<{ backend: FakeBackend; router: Awaited<ReturnType<typeof renderRouter>> }> {
  const user = opts.user === undefined ? USER : opts.user;
  const backend = createFakeBackend({ db: opts.db, user, rpc: opts.rpc });
  setBackend(backend);
  await seedSession(user);
  for (const [k, v] of Object.entries(opts.storage ?? {})) await AsyncStorage.setItem(k, v);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  onTestCleanup(() => queryClient.clear());

  function RootLayout() {
    return (
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BuildingProvider>
              <ToastProvider>
                <Stack />
                <DialogHost />
              </ToastProvider>
            </BuildingProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    );
  }

  const router = await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl });
  // renderRouter sahte zamanlayıcı açıp kapatmıyor; ağ yanıtları gerçek zaman ister.
  // İlk çizimde kurulan zamanlayıcılar sahte saatte kalıp hiç çalışmamasın: ekran bir an açık kalmış gibi ilerletilir.
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  jest.useRealTimers();
  return { backend, router };
}
