import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bina-defteri:bekleyen-davet';

export const pendingInvite = {
  get: () => AsyncStorage.getItem(KEY).catch(() => null),
  set: (code: string) => AsyncStorage.setItem(KEY, code).catch(() => undefined),
  clear: () => AsyncStorage.removeItem(KEY).catch(() => undefined),
};
