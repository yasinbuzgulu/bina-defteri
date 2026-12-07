import { router } from 'expo-router';
import { ArrowLeftRight } from 'lucide-react-native';

import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';

import { HeaderIconButton } from './HeaderIconButton';

/** AP-04: birden fazla apartman varsa başlıkta seçici; tek apartmanda görünmez. */
export function BuildingSwitchButton() {
  const { memberships } = useBuilding();
  if (!memberships || memberships.length < 2) return null;
  return (
    <HeaderIconButton
      icon={ArrowLeftRight}
      label={tr.building.switcherTitle}
      onPress={() => router.push('/apartmanlar')}
    />
  );
}
