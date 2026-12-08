import * as Haptics from 'expo-haptics';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, CountUpMoney, HeroCard, Icon } from '@/components';
import { tr } from '@/i18n/tr';
import { addMonths, currentPeriod, formatPeriod } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { hitSlop, minTouch, radius, spacing, useTheme } from '@/theme';

import type { CashMonth } from './api';

/** ‹ Aralık 2026 › — gelecek aylara gidilmez. */
export function MonthSwitcher({
  donem,
  onChange,
}: {
  donem: string;
  onChange: (d: string) => void;
}) {
  const canNext = donem < currentPeriod();
  const go = (delta: number) => {
    Haptics.selectionAsync().catch(() => undefined);
    onChange(addMonths(donem, delta));
  };
  return (
    <View style={styles.switcher}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr.cash.prevMonth}
        hitSlop={hitSlop}
        onPress={() => go(-1)}
        style={styles.arrow}
      >
        <Icon icon={ChevronLeft} size={22} color="primary" />
      </Pressable>
      <AppText variant="headline" style={styles.month} accessibilityRole="header">
        {formatPeriod(donem)}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr.cash.nextMonth}
        accessibilityState={{ disabled: !canNext }}
        disabled={!canNext}
        hitSlop={hitSlop}
        onPress={() => go(1)}
        style={[styles.arrow, !canNext && styles.disabled]}
      >
        <Icon icon={ChevronRight} size={22} color="primary" />
      </Pressable>
    </View>
  );
}

/** GD-02: ayın kasa bakiyesi + gelir/gider (lacivert kart). Yalnız toplamlar. */
export function CashMonthCard({ data }: { data: CashMonth }) {
  const isCurrent = data.donem === currentPeriod();
  const net = data.gelir - data.gider;
  return (
    <View style={styles.card}>
      <HeroCard>
        <AppText variant="overline" color="onHeroMuted">
          {(isCurrent ? tr.cash.balance : tr.cash.balanceAtEnd).toLocaleUpperCase('tr-TR')}
        </AppText>
        <CountUpMoney value={data.bakiye} decimals variant="amount" color="onHero" />
        <View style={styles.split}>
          <FlowPill icon={ArrowDownLeft} label={tr.cash.income} value={data.gelir} />
          <FlowPill icon={ArrowUpRight} label={tr.cash.expense} value={data.gider} />
        </View>
        <AppText variant="footnote" color="onHeroMuted">
          {net >= 0 ? tr.cash.netPlus(formatMoney(net)) : tr.cash.netMinus(formatMoney(-net))}
          {data.aidat_beklenen > 0
            ? ` · ${tr.cash.duesExpected(formatMoney(data.aidat_beklenen, { decimals: false }))}`
            : ''}
        </AppText>
      </HeroCard>
    </View>
  );
}

function FlowPill({ icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <View style={styles.pill} accessible accessibilityLabel={`${label}: ${formatMoney(value)}`}>
      <View style={styles.pillIcon}>
        <Icon icon={icon} size={14} rawColor="#FFFFFF" />
      </View>
      <View style={styles.pillText}>
        <AppText variant="caption" color="onHeroMuted">
          {label}
        </AppText>
        <AppText variant="headline" color="onHero" tabular numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(value, { decimals: false })}
        </AppText>
      </View>
    </View>
  );
}

/** Kategori renkleri: ana rengin tonları (renk tek başına bilgi taşımaz, etiket her zaman yazılı). */
const SHADES = [1, 0.72, 0.5, 0.34, 0.22, 0.14, 0.09];

/** Gider kategorileri: üstte tek parça oran şeridi, altında etiketli satırlar. */
export function CategoryBars({ data }: { data: CashMonth }) {
  const { colors } = useTheme();
  if (!data.kategoriler.length) return null;
  return (
    <View style={styles.section}>
      <AppText variant="headline" style={styles.sectionHeader}>
        {tr.cash.byCategory}
      </AppText>
      <Card style={styles.bars}>
        <View style={[styles.stack, { backgroundColor: colors.surfaceMuted }]}>
          {data.kategoriler.map((k, i) => (
            <View
              key={k.kategori}
              style={{
                flex: k.tutar,
                backgroundColor: colors.primary,
                opacity: SHADES[Math.min(i, SHADES.length - 1)],
              }}
            />
          ))}
        </View>
        {data.kategoriler.map((k, i) => {
          // yüzde gösterim içindir; para hesabı değildir
          const pct = data.gider > 0 ? Math.round((k.tutar * 100) / data.gider) : 0;
          return (
            <View
              key={k.kategori}
              style={styles.barRow}
              accessible
              accessibilityLabel={`${tr.cash.category[k.kategori]}: ${formatMoney(k.tutar)}, yüzde ${pct}`}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: colors.primary,
                    opacity: SHADES[Math.min(i, SHADES.length - 1)],
                  },
                ]}
              />
              <AppText variant="subhead" style={styles.barName}>
                {tr.cash.category[k.kategori]}
              </AppText>
              <AppText variant="footnote" color="textTertiary" tabular>
                {`%${pct}`}
              </AppText>
              <AppText variant="subhead" weight="600" tabular style={styles.barAmount}>
                {formatMoney(k.tutar, { decimals: false })}
              </AppText>
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  arrow: {
    width: minTouch,
    height: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  month: { flex: 1, textAlign: 'center' },
  card: { marginBottom: spacing.xxl },
  split: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.sm },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  pillIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { flex: 1 },
  section: { marginBottom: spacing.xxl },
  sectionHeader: { marginHorizontal: spacing.xs, marginBottom: spacing.sm },
  bars: { gap: spacing.md },
  stack: {
    flexDirection: 'row',
    height: 14,
    borderRadius: radius.pill,
    overflow: 'hidden',
    gap: 2,
    marginBottom: spacing.xs,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  barName: { flex: 1 },
  barAmount: { minWidth: 72, textAlign: 'right' },
});
