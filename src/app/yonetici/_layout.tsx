import { Redirect } from 'expo-router';
import { Bell, Building2, Home, User, Wallet } from 'lucide-react-native';

import { AppTabs } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useUnreadAnnouncements } from '@/features/announcements/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useManagerDashboard } from '@/features/home/api';
import { tr } from '@/i18n/tr';

export default function ManagerTabs() {
  const { session, userId } = useAuth();
  const { building, isManager, isLoading } = useBuilding();
  const dash = useManagerDashboard(isManager ? building?.id : undefined);
  const unread = useUnreadAnnouncements(building?.id, userId).data?.length ?? 0;
  if (session === null) return <Redirect href="/" />;
  if (isLoading) return null;
  if (!building || !isManager) return <Redirect href="/" />;
  const pending = dash.data?.pendingPayments ?? 0;
  return (
    <AppTabs
      tabs={[
        {
          name: 'ana',
          href: '/yonetici/ana',
          label: tr.tabs.home,
          sf: 'house',
          sfSelected: 'house.fill',
          icon: Home,
        },
        {
          name: 'daireler',
          href: '/yonetici/daireler',
          label: tr.tabs.units,
          sf: 'building.2',
          sfSelected: 'building.2.fill',
          icon: Building2,
        },
        {
          name: 'kasa',
          href: '/yonetici/kasa',
          label: tr.tabs.cash,
          sf: 'turkishlirasign.circle',
          sfSelected: 'turkishlirasign.circle.fill',
          icon: Wallet,
          badge: pending > 0 ? String(pending) : undefined,
        },
        {
          name: 'duyurular',
          href: '/yonetici/duyurular',
          label: tr.tabs.announcements,
          sf: 'megaphone',
          sfSelected: 'megaphone.fill',
          icon: Bell,
          badge: unread > 0 ? String(unread) : undefined,
        },
        {
          name: 'profil',
          href: '/yonetici/profil',
          label: tr.tabs.profile,
          sf: 'person.crop.circle',
          sfSelected: 'person.crop.circle.fill',
          icon: User,
        },
      ]}
    />
  );
}
