/* Ekran testleri için ortak kurulum (jest setupFiles). */
import { backendFetch } from './backend';

process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://supabase.test';
process.env.EXPO_PUBLIC_SUPABASE_KEY = 'test-anon-key';

// supabase-js global fetch'i istemci oluşurken yakalar: yönlendirme en başta kurulmalı.
globalThis.fetch = backendFetch as typeof fetch;

// Animasyonlar: bkz. src/test/mocks/reanimated.ts. expo-router/testing-library de reanimated'i
// `react-native-reanimated/mock` ile taklit eder; o yol package.json moduleNameMapper ile aynı dosyaya gider.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-reanimated', () => require('./mocks/reanimated'));

// Yerel modüller: testte gerçek cihaz davranışı yok; çağrılar kaydedilir.
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(() => Promise.resolve()),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('expo-share-intent', () => ({
  ShareIntentProvider: ({ children }: { children: unknown }) => children,
  useShareIntentContext: jest.fn(() => ({
    isReady: true,
    hasShareIntent: false,
    shareIntent: { files: null, text: null, webUrl: null, type: null },
    resetShareIntent: jest.fn(),
    error: null,
  })),
  getShareExtensionKey: () => 'binadefteriShareKey',
}));

// react-query sonuçları bileşenlere varsayılan olarak setTimeout(0) ile bildirir; expo-router testleri
// sahte zamanlayıcı açtığında bu bildirimler kaybolur. Testte bildirim mikro görevle yapılır.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@tanstack/react-query').notifyManager.setScheduler((cb: () => void) =>
  Promise.resolve().then(cb),
);
