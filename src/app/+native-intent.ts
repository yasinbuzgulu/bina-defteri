import { getShareExtensionKey } from 'expo-share-intent';

import { isShareIntentPath } from '@/features/share/sharedFile';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (isShareIntentPath(path, getShareExtensionKey())) return '/dekont-paylas';
  } catch {
    // Yönlendirme hatası uygulamanın açılmasını engellemesin.
  }
  return path;
}
