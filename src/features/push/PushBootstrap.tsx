import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';

import { configureNotificationHandler, registerPushToken } from './push';

configureNotificationHandler();

/**
 * Oturum açıkken, izin daha önce verildiyse token'ı sessizce yeniler.
 * Bildirime dokunulunca ilgili apartmanın duyurular sekmesini açar.
 */
export function PushBootstrap() {
  const { userId } = useAuth();
  const { memberships, setActive } = useBuilding();

  useEffect(() => {
    if (userId) registerPushToken().catch(() => undefined);
  }, [userId]);

  useEffect(() => {
    if (Platform.OS === 'web' || !userId || !memberships) return;
    const open = (data: Record<string, unknown> | undefined) => {
      if (data?.tur !== 'duyuru' && data?.tur !== 'rapor') return;
      const m = memberships.find((x) => x.building_id === data.building_id);
      if (!m) return;
      setActive(m.building_id);
      const manager = m.rol === 'yonetici' || m.rol === 'yardimci';
      if (data.tur === 'rapor') {
        // RP-02: "rapor hazır" → ilgili ayın rapor ekranı
        if (manager)
          router.push({
            pathname: '/rapor',
            params: { donem: typeof data.donem === 'string' ? data.donem : '' },
          });
        return;
      }
      router.push(manager ? '/yonetici/duyurular' : '/sakin/duyurular');
    };
    const sub = Notifications.addNotificationResponseReceivedListener((r) =>
      open(r.notification.request.content.data),
    );
    return () => sub.remove();
  }, [userId, memberships, setActive]);

  return null;
}
