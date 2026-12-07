import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bina-defteri:bekleyen-davet';

/** Giriş yapmadan açılan davet bağlantısının kodu; girişten sonra kaldığı yerden devam edilir. */
export const pendingInvite = {
  get: () => AsyncStorage.getItem(KEY).catch(() => null),
  set: (code: string) => AsyncStorage.setItem(KEY, code).catch(() => undefined),
  clear: () => AsyncStorage.removeItem(KEY).catch(() => undefined),
};
