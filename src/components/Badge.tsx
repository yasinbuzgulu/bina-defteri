import { StyleSheet, View } from 'react-native';

import { tr } from '@/i18n/tr';
import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

export type BadgeStatus =
  | 'odendi'
  | 'bekliyor'
  | 'gecikti'
  | 'bos'
  | 'onayBekliyor'
  | 'reddedildi'
  | 'iptal'
  | 'alacakli'
  | 'neutral';

type Props = { status: BadgeStatus; label?: string };

/** Durum rozeti: renk her zaman yazıyla birlikte (renk körü kullanıcılar için). */
export function Badge({ status, label }: Props) {
  const { colors } = useTheme();
  const map = {
    odendi: [colors.successSoft, 'success'],
    alacakli: [colors.successSoft, 'success'],
    bekliyor: [colors.warningSoft, 'warning'],
    onayBekliyor: [colors.warningSoft, 'warning'],
    gecikti: [colors.dangerSoft, 'danger'],
    reddedildi: [colors.dangerSoft, 'danger'],
    bos: [colors.surfaceMuted, 'textSecondary'],
    iptal: [colors.surfaceMuted, 'textSecondary'],
    neutral: [colors.surfaceMuted, 'textSecondary'],
  } as const;
  const [bg, fg] = map[status];
  const text = label ?? (status === 'neutral' ? '' : tr.status[status]);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]} accessibilityRole="text">
      <View style={[styles.dot, { backgroundColor: colors[fg] }]} />
      <AppText variant="caption" color={fg} weight="600">
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
