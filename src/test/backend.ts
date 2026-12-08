/**
 * Testte etkin sahte arka uç. `src/test/setup.ts` global fetch'i buraya yönlendirir;
 * supabase-js fetch'i istemci oluşurken yakaladığı için yönlendirme modül yüklenmeden kurulur.
 */
import type { FakeBackend } from './fakeBackend';

let current: FakeBackend | null = null;

export function setBackend(b: FakeBackend | null) {
  current = b;
}

export function backendFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!current) {
    return Promise.reject(
      new Error(`Testte sahte arka uç kurulmadı (renderScreen kullanın): ${String(input)}`),
    );
  }
  return current.fetch(input, init);
}

/** Testten sonra temizlenecek işler (ör. QueryClient önbelleği). renderScreen kaydeder. */
const cleanups: (() => void)[] = [];

export function onTestCleanup(fn: () => void) {
  cleanups.push(fn);
}

/**
 * setupAfterEnv her testten sonra çağırır. Bu dosya bilerek hafif tutulur: buradan uygulama
 * modülü import edilirse test dosyalarındaki jest.mock'lardan önce yüklenir ve taklitler devreye girmez.
 */
export function runTestCleanups() {
  for (const fn of cleanups.splice(0)) fn();
}
