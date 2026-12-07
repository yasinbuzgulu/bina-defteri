import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { minTouch, radius, spacing, type ThemeColors, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  title: string;
  subtitle?: string;
  value?: string;
  right?: ReactNode;
  left?: ReactNode;
  icon?: LucideIcon;
  iconColor?: keyof ThemeColors;
  iconBg?: keyof ThemeColors;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  titleColor?: keyof ThemeColors;
  isLast?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

/** iOS tarzı liste satırı. Gruplu bölüm (ListSection) içinde kullanılır. */
export function ListRow({
  title,
  subtitle,
  value,
  right,
  left,
  icon,
  iconColor = 'primary',
  iconBg = 'surfaceMuted',
  onPress,
  chevron = !!onPress,
  destructive,
  titleColor = 'text',
  isLast,
  accessibilityLabel,
  testID,
}: Props) {
  const { colors } = useTheme();
  const content = (
    <View style={styles.row}>
      {left ? <View style={styles.left}>{left}</View> : null}
      {icon && (
        <View style={[styles.iconWrap, { backgroundColor: colors[iconBg] }]}>
          <Icon icon={icon} size={18} color={destructive ? 'danger' : iconColor} />
        </View>
      )}
      <View
        style={[
          styles.main,
          !isLast && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.texts}>
          <AppText variant="body" color={destructive ? 'danger' : titleColor} numberOfLines={2}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {value ? (
          <AppText variant="body" color="textSecondary" tabular numberOfLines={1}>
            {value}
          </AppText>
        ) : null}
        {right}
        {chevron && <Icon icon={ChevronRight} size={18} color="textTertiary" />}
      </View>
    </View>
  );
  if (!onPress) return <View testID={testID}>{content}</View>;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => pressed && { backgroundColor: colors.surfaceMuted }}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    minHeight: minTouch + 6,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  left: { marginRight: spacing.md },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingRight: spacing.lg,
    minHeight: minTouch + 6,
  },
  texts: { flex: 1, gap: 2 },
});
