import { getShareExtensionKey } from 'expo-share-intent';

import { isShareIntentPath } from '@/features/share/sharedFile';

/**
 * DK-03: iOS paylaşım eklentisi uygulamayı "binadefteri://dataUrl=..." ile açar.
 * Bu bağlantıyı dekont karşılama ekranına yönlendiririz; diğer bağlantılar olduğu gibi kalır.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (isShareIntentPath(path, getShareExtensionKey())) return '/dekont-paylas';
  } catch {
    // yönlendirme hatası uygulamayı açmayı engellemesin
  }
  return path;
}
