import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { tr } from '@/i18n/tr';
import { supabase } from '@/lib/supabase';

const TOKEN_KEY = 'bina-defteri:push-token';
const DISMISS_KEY = 'bina-defteri:push-sorma';

export type PushStatus = 'unsupported' | 'undetermined' | 'granted' | 'denied';

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function getPushStatus(): Promise<PushStatus> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
}

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function registerPushToken(): Promise<boolean> {
  if ((await getPushStatus()) !== 'granted') return false;
  const id = projectId();
  if (!id) return false;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const { error } = await supabase.rpc('register_push_token', {
      p_token: token,
      p_platform: Platform.OS === 'android' ? 'android' : 'ios',
    });
    if (error) return false;
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return true;
  } catch {
    return false;
  }
}

// Android 13+ kanal yokken izin penceresini göstermiyor.
async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: tr.push.channel,
    importance: AndroidImportance.HIGH,
  });
}

export async function enablePush(): Promise<PushStatus> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  await ensureAndroidChannel();
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return 'denied';
  await registerPushToken();
  return 'granted';
}

// Başka hesabın bildirimi bu cihaza gelmesin.
export async function unregisterPushToken(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await supabase.from('push_tokens').delete().eq('token', token);
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function isPushPromptDismissed(): Promise<boolean> {
  return (await AsyncStorage.getItem(DISMISS_KEY)) === '1';
}

export async function dismissPushPrompt(): Promise<void> {
  await AsyncStorage.setItem(DISMISS_KEY, '1');
}
