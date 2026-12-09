import { router } from 'expo-router';
import { ArrowLeftRight } from 'lucide-react-native';

import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';

import { HeaderIconButton } from './HeaderIconButton';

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
