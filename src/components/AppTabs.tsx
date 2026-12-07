import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useTheme } from '@/theme';

import type { AppTabsProps } from './AppTabs.types';

/** iOS/Android: sistem sekme çubuğu (SF Symbols, Liquid Glass). */
export function AppTabs({ tabs }: AppTabsProps) {
  const { colors } = useTheme();
  return (
    <NativeTabs tintColor={colors.primary} badgeBackgroundColor={colors.danger}>
      {tabs.map((t) => (
        <NativeTabs.Trigger key={t.name} name={t.name}>
          <NativeTabs.Trigger.Icon sf={{ default: t.sf, selected: t.sfSelected ?? t.sf }} />
          <NativeTabs.Trigger.Label>{t.label}</NativeTabs.Trigger.Label>
          {t.badge ? <NativeTabs.Trigger.Badge>{t.badge}</NativeTabs.Trigger.Badge> : null}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
