import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

/** Sihirbaz adım göstergesi: ince çubuklar + "Adım 1 / 3". */
export function ProgressSteps({
  step,
  total,
  label,
}: {
  step: number;
  total: number;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} accessible accessibilityLabel={label}>
      <View style={styles.bars}>
        {Array.from({ length: total }).map((_, i) => (
          <View
            key={i}
            style={[styles.bar, { backgroundColor: i < step ? colors.primary : colors.border }]}
          />
        ))}
      </View>
      <AppText variant="footnote" color="textSecondary" weight="600">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, marginBottom: spacing.xl },
  bars: { flexDirection: 'row', gap: spacing.xs + 2 },
  bar: { flex: 1, height: 4, borderRadius: radius.pill },
});
