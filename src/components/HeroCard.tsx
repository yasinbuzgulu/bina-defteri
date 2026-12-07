import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

/** Ana ekranın lacivert özet kartı (defter kapağı). */
export function HeroCard({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.heroFrom, colors.heroTo]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );
}

/** İnce ilerleme çubuğu (koyu zemin üstünde). */
export function HeroProgress({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      <View style={[styles.fill, { width: `${pct * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row' },
  inner: { flex: 1, padding: spacing.xl, gap: spacing.sm },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
});
