import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { cardShadow, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** Bankacılık uygulamalarındaki gibi yuvarlak ikonlu hızlı işlem. */
export function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  const { colors, scheme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrap,
        pressed && { opacity: 0.6, transform: [{ scale: 0.96 }] },
      ]}
    >
      <View
        style={[
          styles.circle,
          { backgroundColor: colors.surface, borderColor: colors.hairline },
          scheme === 'light' ? cardShadow : { borderWidth: StyleSheet.hairlineWidth },
        ]}
      >
        <Icon icon={icon} size={22} color="primary" />
      </View>
      <AppText
        variant="caption"
        color="textSecondary"
        align="center"
        numberOfLines={2}
        weight="500"
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: spacing.xs + 2, minHeight: 44 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
