import { router } from 'expo-router';
import { ArrowLeftRight } from 'lucide-react-native';

import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';

import { HeaderIconButton } from './HeaderIconButton';

/**
 * AP-04 / TF-04: başlıkta apartman ve rol seçici. Tek apartmanda da görünür: aynı kişi
 * başka bir apartmanda yönetici ya da sakin olabilir (ekle / davet koduyla katıl buradan).
 */
export function BuildingSwitchButton() {
  const { memberships } = useBuilding();
  if (!memberships || memberships.length === 0) return null;
  return (
    <HeaderIconButton
      icon={ArrowLeftRight}
      label={tr.building.switcherTitle}
      onPress={() => router.push('/apartmanlar')}
    />
  );
}
