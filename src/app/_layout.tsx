import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
} from '@tanstack/react-query';
import { router, Stack, usePathname } from 'expo-router';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DialogHost, ToastProvider } from '@/components';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { BuildingProvider } from '@/features/building/BuildingProvider';
import { PushBootstrap } from '@/features/push/PushBootstrap';
import { tr } from '@/i18n/tr';
import { ThemeProvider, useTheme } from '@/theme';
import { stackScreenOptions } from '@/theme/navigation';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
}
onlineManager.setOnline(true);

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
          mutations: { retry: 0 },
        },
      }),
  );
  return (
    <ShareIntentProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ThemeProvider>
            <QueryClientProvider client={queryClient}>
              <AuthProvider>
                <BuildingProvider>
                  <ToastProvider>
                    <PushBootstrap />
                    <RootStack />
                    <DialogHost />
                  </ToastProvider>
                </BuildingProvider>
              </AuthProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ShareIntentProvider>
  );
}

function ShareIntentWatcher() {
  const { hasShareIntent, shareIntent } = useShareIntentContext();
  const pathname = usePathname();
  const hasFile = hasShareIntent && !!shareIntent.files?.length;
  useEffect(() => {
    if (hasFile && pathname !== '/dekont-paylas') router.navigate('/dekont-paylas');
  }, [hasFile, pathname]);
  return null;
}

function RootStack() {
  const theme = useTheme();
  useEffect(() => {
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => undefined), 300);
    return () => clearTimeout(t);
  }, []);
  const sheet = {
    presentation: 'modal' as const,
    headerLargeTitle: false,
  };
  return (
    <>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={stackScreenOptions(theme)}>
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="giris" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="kod" options={{ title: '', headerBackTitle: tr.common.back }} />
        <Stack.Screen
          name="profil-tamamla"
          options={{ title: '', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="baslangic" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="apartman-yeni" options={{ title: tr.building.wizardTitle, ...sheet }} />
        <Stack.Screen name="davet-kodu" options={{ title: tr.invite.joinTitle, ...sheet }} />
        <Stack.Screen name="davet/[kod]" options={{ title: tr.invite.confirmTitle }} />
        <Stack.Screen name="yonetici" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="sakin" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="daire-ekle" options={{ title: tr.units.addTitle, ...sheet }} />
        <Stack.Screen name="davet-olustur" options={{ title: tr.invite.title, ...sheet }} />
        <Stack.Screen name="sakin-ekle" options={{ title: tr.offline.title, ...sheet }} />
        <Stack.Screen name="tasindi" options={{ title: tr.moveOut.title, ...sheet }} />
        <Stack.Screen name="daire-ayar" options={{ title: tr.units.settings, ...sheet }} />
        <Stack.Screen name="odeme-kaydet" options={{ title: tr.payment.title, ...sheet }} />
        <Stack.Screen name="yonetim" options={{ title: tr.team.title }} />
        <Stack.Screen name="odeme-duzelt" options={{ title: tr.payment.editTitle, ...sheet }} />
        <Stack.Screen name="gider-ekle" options={{ title: tr.expense.title, ...sheet }} />
        <Stack.Screen name="ek-borc" options={{ title: tr.extra.title, ...sheet }} />
        <Stack.Screen name="dekont-incele" options={{ title: tr.review.title, ...sheet }} />
        <Stack.Screen name="rapor" options={{ title: tr.report.screenTitle, ...sheet }} />
        <Stack.Screen name="hukuki/[doc]" options={{ title: '', ...sheet }} />
        <Stack.Screen name="duyuru-yaz" options={{ title: tr.announcements.compose, ...sheet }} />
        <Stack.Screen name="odedim" options={{ title: tr.iPaid.title, ...sheet }} />
        <Stack.Screen name="ayarlar" options={{ title: tr.settings.title, ...sheet }} />
        <Stack.Screen name="apartmanlar" options={{ title: tr.building.switcherTitle, ...sheet }} />
        <Stack.Screen name="dekont-paylas" options={{ title: tr.shareIn.title, ...sheet }} />
      </Stack>
      <ShareIntentWatcher />
    </>
  );
}
