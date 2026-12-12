import { backendFetch } from './backend';

process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://supabase.test';
process.env.EXPO_PUBLIC_SUPABASE_KEY = 'test-anon-key';

// supabase-js fetch'i istemci oluşurken yakalıyor; yönlendirme en başta kurulmalı.
globalThis.fetch = backendFetch as typeof fetch;

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-reanimated', () => require('./mocks/reanimated'));

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));
// Android'de modül yüklenirken yerel kanal yöneticisini arıyor; test ortamında yok.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'undetermined' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(() => Promise.resolve({ data: 'ExponentPushToken[test]' })),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { HIGH: 4 },
}));
// Android sürümü yüklenirken yerel modülü zorunlu arıyor; test ortamında yok.
jest.mock('@react-native-community/datetimepicker', () => () => null);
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

// react-query setTimeout ile bildiriyor; renderRouter'ın sahte zamanlayıcısında bu bildirimler kayboluyor.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@tanstack/react-query').notifyManager.setScheduler((cb: () => void) =>
  Promise.resolve().then(cb),
);

jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { createElement } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return ({ children, renderRightActions }: any) =>
    createElement(View, null, children, renderRightActions?.());
});
