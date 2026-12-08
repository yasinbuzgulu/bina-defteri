import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { radius, spacing, useTheme } from '@/theme';

/**
 * Ana ekranın lacivert özet kartı ("defter kapağı").
 * Sağ altta çok soluk bir apartman cephesi (pencere ızgarası) deseni vardır.
 */
export function HeroCard({ children, pattern = true }: { children: ReactNode; pattern?: boolean }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.heroFrom, colors.heroTo]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      {pattern ? <FacadePattern /> : null}
      <View style={styles.glow} pointerEvents="none" />
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );
}

/** Pencere ızgarası: 4 sütun × 5 kat; bazı pencereler "yanık" (biraz daha parlak). */
function FacadePattern() {
  const cols = 4;
  const rows = 5;
  const w = 14;
  const h = 18;
  const gap = 8;
  const lit = new Set([2, 5, 11, 14, 17]);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      cells.push(
        <Rect
          key={i}
          x={c * (w + gap)}
          y={r * (h + gap)}
          width={w}
          height={h}
          rx={3}
          fill="#FFFFFF"
          opacity={lit.has(i) ? 0.12 : 0.05}
        />,
      );
    }
  }
  const width = cols * (w + gap);
  const height = rows * (h + gap);
  return (
    <View
      style={styles.pattern}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height}>
        {cells}
      </Svg>
    </View>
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

export type UnitStripStatus = 'paid' | 'partial' | 'open';

/**
 * Daire şeridi: her daire bir dilim. Dolu = ödedi, yarı saydam = kısmen, soluk = ödemedi.
 * Renk tek başına bilgi taşımaz; altında "7/12 daire ödedi" yazısı her zaman vardır.
 */
export function UnitStrip({ statuses }: { statuses: UnitStripStatus[] }) {
  const paid = statuses.filter((s) => s === 'paid').length;
  return (
    <View
      style={styles.strip}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: statuses.length, now: paid }}
    >
      {statuses.map((s, i) => (
        <View
          key={i}
          style={[
            styles.segment,
            {
              backgroundColor:
                s === 'paid'
                  ? '#FFFFFF'
                  : s === 'partial'
                    ? 'rgba(255,255,255,0.5)'
                    : 'rgba(255,255,255,0.16)',
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', flexDirection: 'row' },
  inner: { flex: 1, padding: spacing.xl, gap: spacing.sm },
  pattern: { position: 'absolute', right: -6, top: -18, transform: [{ rotate: '-8deg' }] },
  glow: {
    position: 'absolute',
    top: -80,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  strip: { flexDirection: 'row', gap: 4, marginTop: spacing.md, height: 8 },
  segment: { flex: 1, borderRadius: 4 },
});
