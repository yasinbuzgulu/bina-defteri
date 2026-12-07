import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';

type Props = {
  icon: LucideIcon;
  title: string;
  body?: string;
  actionTitle?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'tinted';
};

/** Boş durum: tek cümle + tek aksiyonla yönlendirir. */
export function EmptyState({
  icon,
  title,
  body,
  actionTitle,
  onAction,
  actionVariant = 'primary',
}: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.iconCircle, { backgroundColor: colors.surfaceMuted }]}>
        <Icon icon={icon} size={30} color="primary" />
      </View>
      <AppText variant="title3" align="center">
        {title}
      </AppText>
      {body ? (
        <AppText variant="callout" color="textSecondary" align="center" style={styles.body}>
          {body}
        </AppText>
      ) : null}
      {actionTitle && onAction ? (
        <Button
          title={actionTitle}
          onPress={onAction}
          variant={actionVariant}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.huge,
    gap: spacing.sm,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  body: { maxWidth: 320 },
  action: { marginTop: spacing.lg, alignSelf: 'stretch' },
});
