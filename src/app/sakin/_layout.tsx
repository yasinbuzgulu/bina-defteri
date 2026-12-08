import { Redirect } from 'expo-router';
import { Bell, Clock, Home, User } from 'lucide-react-native';

import { AppTabs } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useUnreadAnnouncements } from '@/features/announcements/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';

export default function ResidentTabs() {
  const { session, userId } = useAuth();
  const { building, isManager, isLoading } = useBuilding();
  const unread = useUnreadAnnouncements(building?.id, userId).data?.length ?? 0;
  if (session === null) return <Redirect href="/" />;
  if (isLoading) return null;
  if (!building || isManager) return <Redirect href="/" />;
  return (
    <AppTabs
      tabs={[
        {
          name: 'ana',
          href: '/sakin/ana',
          label: tr.tabs.home,
          sf: 'house',
          sfSelected: 'house.fill',
          icon: Home,
        },
        {
          name: 'gecmis',
          href: '/sakin/gecmis',
          label: tr.tabs.history,
          sf: 'clock',
          sfSelected: 'clock.fill',
          icon: Clock,
        },
        {
          name: 'duyurular',
          href: '/sakin/duyurular',
          label: tr.tabs.announcements,
          sf: 'megaphone',
          sfSelected: 'megaphone.fill',
          icon: Bell,
          badge: unread > 0 ? String(unread) : undefined,
        },
        {
          name: 'profil',
          href: '/sakin/profil',
          label: tr.tabs.profile,
          sf: 'person.crop.circle',
          sfSelected: 'person.crop.circle.fill',
          icon: User,
        },
      ]}
    />
  );
}
