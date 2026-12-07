import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { forwardRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import type { AppTab, AppTabsProps } from './AppTabs.types';
import { Icon } from './Icon';

/** Web önizlemesi: iOS sekme çubuğuna benzeyen basit alt çubuk. */
export function AppTabs({ tabs }: AppTabsProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs>
      <TabSlot />
      <TabList
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.hairline,
            paddingBottom: insets.bottom || spacing.sm,
          },
        ]}
      >
        {tabs.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href as never} asChild>
            <TabButton tab={t} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

const TabButton = forwardRef<ComponentRef<typeof View>, TabTriggerSlotProps & { tab: AppTab }>(
  function TabButton({ tab, isFocused, ...props }, ref) {
    const color = isFocused ? 'primary' : 'textTertiary';
    return (
      <Pressable
        ref={ref}
        {...props}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        style={styles.item}
      >
        <View>
          <Icon icon={tab.icon} size={24} color={color} strokeWidth={isFocused ? 2.3 : 1.8} />
          {tab.badge ? <Badge text={tab.badge} /> : null}
        </View>
        <AppText variant="caption" color={color} weight={isFocused ? '600' : '500'}>
          {tab.label}
        </AppText>
      </Pressable>
    );
  },
);

function Badge({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.danger }]}>
      <AppText
        variant="caption"
        weight="700"
        style={{ color: '#fff', fontSize: 11, lineHeight: 14 }}
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.xs + 2,
  },
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 44, justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
