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

const cleanups: (() => void)[] = [];

export function onTestCleanup(fn: () => void) {
  cleanups.push(fn);
}

export function runTestCleanups() {
  for (const fn of cleanups.splice(0)) fn();
}
