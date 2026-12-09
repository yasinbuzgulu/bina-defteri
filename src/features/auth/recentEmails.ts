import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEMO_EMAIL } from '@/lib/supabase';

export const RECENT_EMAILS_KEY = 'bina-defteri:son-epostalar';
const MAX = 3;

export function mergeRecent(list: string[], email: string): string[] {
  const e = email.trim().toLowerCase();
  if (!e || e === DEMO_EMAIL) return list.slice(0, MAX);
  return [e, ...list.filter((x) => x !== e)].slice(0, MAX);
}

export async function getRecentEmails(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_EMAILS_KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export async function rememberEmail(email: string): Promise<void> {
  const next = mergeRecent(await getRecentEmails(), email);
  await AsyncStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(next));
}

export async function forgetEmail(email: string): Promise<string[]> {
  const next = (await getRecentEmails()).filter((x) => x !== email);
  await AsyncStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(next));
  return next;
}
