import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useLiveAnnouncements } from '@/features/announcements/live';
import { useBuilding } from '@/features/building/BuildingProvider';

import { configureNotificationHandler, registerPushToken } from './push';

configureNotificationHandler();

export function PushBootstrap() {
  const { userId } = useAuth();
  const { memberships, setActive, building } = useBuilding();
  const qc = useQueryClient();
  useLiveAnnouncements(building?.id);

  useEffect(() => {
    if (userId) registerPushToken().catch(() => undefined);
  }, [userId]);

  useEffect(() => {
    if (Platform.OS === 'web' || !userId || !memberships) return;
    const refresh = (data: Record<string, unknown> | undefined) => {
      if (typeof data?.building_id !== 'string') return;
      if (data.tur === 'duyuru')
        qc.invalidateQueries({ queryKey: ['announcements', data.building_id] });
      if (data.tur === 'odeme') {
        qc.invalidateQueries({ queryKey: ['dashboard', data.building_id] });
        qc.invalidateQueries({ queryKey: ['units', data.building_id] });
        qc.invalidateQueries({ queryKey: ['unit'] });
        qc.invalidateQueries({ queryKey: ['payment-review'] });
      }
    };
    const open = (data: Record<string, unknown> | undefined) => {
      refresh(data);
      if (data?.tur !== 'duyuru' && data?.tur !== 'rapor' && data?.tur !== 'odeme') return;
      const m = memberships.find((x) => x.building_id === data.building_id);
      if (!m) return;
      setActive(m.building_id);
      const manager = m.rol === 'yonetici' || m.rol === 'yardimci';
      if (data.tur === 'odeme') {
        if (manager)
          router.push({ pathname: '/dekont-incele', params: { id: String(data.payment_id) } });
        else router.push('/sakin/gecmis');
        return;
      }
      if (data.tur === 'rapor') {
        if (manager)
          router.push({
            pathname: '/rapor',
            params: { donem: typeof data.donem === 'string' ? data.donem : '' },
          });
        return;
      }
      router.push(manager ? '/yonetici/duyurular' : '/sakin/duyurular');
    };
    const received = Notifications.addNotificationReceivedListener((n) =>
      refresh(n.request.content.data),
    );
    const response = Notifications.addNotificationResponseReceivedListener((r) =>
      open(r.notification.request.content.data),
    );
    return () => {
      received.remove();
      response.remove();
    };
  }, [userId, memberships, setActive, qc]);

  return null;
}
