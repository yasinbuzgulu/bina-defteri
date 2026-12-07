import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Variant = 'primary' | 'secondary' | 'tinted' | 'plain' | 'destructive';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  size?: 'large' | 'medium' | 'small';
  haptic?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
  testID?: string;
};

/**
 * Ekranda en fazla bir "primary" (kehribar) buton olur. Diğer aksiyonlar secondary/tinted/plain.
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  size = 'large',
  haptic,
  style,
  accessibilityHint,
  testID,
}: Props) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const palette = {
    primary: { bg: colors.accent, fg: 'onAccent', border: 'transparent' },
    secondary: { bg: colors.primary, fg: 'onPrimary', border: 'transparent' },
    tinted: { bg: colors.surfaceMuted, fg: 'primary', border: 'transparent' },
    plain: { bg: 'transparent', fg: 'link', border: 'transparent' },
    destructive: { bg: colors.dangerSoft, fg: 'danger', border: 'transparent' },
  } as const;
  const p = palette[variant];
  const height = size === 'large' ? 52 : size === 'medium' ? minTouch : 36;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      hitSlop={size === 'small' ? 6 : undefined}
      onPress={() => {
        if (haptic && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: height,
          backgroundColor: p.bg,
          borderRadius: size === 'small' ? radius.pill : radius.md,
          paddingHorizontal: size === 'small' ? spacing.md : spacing.xl,
          opacity: isDisabled ? 0.45 : pressed ? 0.78 : 1,
        },
        variant === 'plain' && { paddingHorizontal: spacing.sm },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[p.fg]} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon icon={icon} size={size === 'small' ? 16 : 20} color={p.fg} />}
          <AppText variant={size === 'small' ? 'subhead' : 'headline'} color={p.fg} weight="600">
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
