import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, Icon, MoneyText } from '@/components';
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

/** GD-02: ayın kasa bakiyesi + gelir/gider + kategori dağılımı. Yalnız toplamlar. */
export function CashMonthCard({ data }: { data: CashMonth }) {
  const { colors } = useTheme();
  const isCurrent = data.donem === currentPeriod();
  const net = data.gelir - data.gider;
  return (
    <Card style={styles.card}>
      <AppText variant="overline" color="textSecondary">
        {(isCurrent ? tr.cash.balance : tr.cash.balanceAtEnd).toLocaleUpperCase('tr-TR')}
      </AppText>
      <MoneyText kurus={data.bakiye} variant="amount" color={data.bakiye < 0 ? 'danger' : 'text'} />
      <View style={[styles.split, { borderTopColor: colors.hairline }]}>
        <View style={styles.col}>
          <AppText variant="footnote" color="textSecondary">
            {tr.cash.income}
          </AppText>
          <MoneyText kurus={data.gelir} variant="amountSmall" color="success" decimals={false} />
        </View>
        <View style={styles.col}>
          <AppText variant="footnote" color="textSecondary">
            {tr.cash.expense}
          </AppText>
          <MoneyText kurus={data.gider} variant="amountSmall" decimals={false} />
        </View>
      </View>
      <AppText variant="footnote" color="textSecondary">
        {net >= 0 ? tr.cash.netPlus(formatMoney(net)) : tr.cash.netMinus(formatMoney(-net))}
        {data.aidat_beklenen > 0
          ? ` · ${tr.cash.duesExpected(formatMoney(data.aidat_beklenen, { decimals: false }))}`
          : ''}
      </AppText>
    </Card>
  );
}

/** Gider kategorileri: yatay çubuklar, tutar ve yüzde yazıyla. */
export function CategoryBars({ data }: { data: CashMonth }) {
  const { colors } = useTheme();
  if (!data.kategoriler.length) return null;
  const max = Math.max(...data.kategoriler.map((k) => k.tutar));
  return (
    <View style={styles.section}>
      <AppText variant="footnote" color="textSecondary" style={styles.sectionHeader}>
        {tr.cash.byCategory.toLocaleUpperCase('tr-TR')}
      </AppText>
      <Card style={styles.bars}>
        {data.kategoriler.map((k) => {
          // yüzde gösterim içindir; para hesabı değildir
          const pct = data.gider > 0 ? Math.round((k.tutar * 100) / data.gider) : 0;
          return (
            <View
              key={k.kategori}
              style={styles.barRow}
              accessible
              accessibilityLabel={`${tr.cash.category[k.kategori]}: ${formatMoney(k.tutar)}, yüzde ${pct}`}
            >
              <View style={styles.barLabels}>
                <AppText variant="subhead">{tr.cash.category[k.kategori]}</AppText>
                <AppText variant="subhead" tabular>
                  {formatMoney(k.tutar, { decimals: false })}
                  <AppText variant="footnote" color="textTertiary">{`  %${pct}`}</AppText>
                </AppText>
              </View>
              <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
                <View
                  style={[
                    styles.fill,
                    { backgroundColor: colors.primary, width: `${(k.tutar / max) * 100}%` },
                  ]}
                />
              </View>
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
  card: { gap: spacing.xs, marginBottom: spacing.xxl },
  split: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    marginBottom: spacing.xs,
  },
  col: { flex: 1, gap: 2 },
  section: { marginBottom: spacing.xxl },
  sectionHeader: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  bars: { gap: spacing.lg },
  barRow: { gap: spacing.sm },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
});
