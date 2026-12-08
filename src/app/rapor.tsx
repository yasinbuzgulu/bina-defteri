import * as Haptics from 'expo-haptics';
import { FileText, ShieldAlert } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  Skeleton,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { MonthSwitcher } from '@/features/cash/CashMonthCard';
import { useReportData } from '@/features/report/api';
import type { ReportKind } from '@/features/report/html';
import { shareReportPdf } from '@/features/report/share';
import { tr } from '@/i18n/tr';
import { currentPeriod, formatPeriod, isValidPeriod } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { radius, spacing, useTheme } from '@/theme';

/** RP-01: aylık rapor — ay ve tür seç, PDF oluştur, paylaş. */
export default function ReportScreen() {
  const { building, isManager } = useBuilding();
  // RP-02: "rapor hazır" bildirimi ilgili ayla açar.
  const params = useLocalSearchParams<{ donem?: string }>();
  const [donem, setDonem] = useState(
    params.donem && isValidPeriod(params.donem) ? params.donem : currentPeriod(),
  );
  const [kind, setKind] = useState<ReportKind>('paylasim');
  const [busy, setBusy] = useState(false);
  const { colors } = useTheme();
  const toast = useToast();
  const data = useReportData(building ?? null, donem, kind);
  const r = data.input;

  const create = async () => {
    if (!r) return;
    setBusy(true);
    try {
      await shareReportPdf(r);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (e) {
      toast(`${tr.report.failed}: ${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  };

  if (!isManager) {
    return (
      <>
        <ModalCancel />
        <EmptyState icon={FileText} title={tr.report.managerOnly} />
      </>
    );
  }

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={tr.report.create}
            icon={FileText}
            onPress={create}
            loading={busy}
            disabled={!r}
          />
        }
      >
        <MonthSwitcher donem={donem} onChange={setDonem} />
        <SegmentedControl<ReportKind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'paylasim', label: tr.report.kindShare },
            { value: 'yonetici', label: tr.report.kindManager },
          ]}
        />
        <View
          style={[
            styles.help,
            { backgroundColor: kind === 'yonetici' ? colors.warningSoft : colors.surfaceMuted },
          ]}
        >
          {kind === 'yonetici' ? <Icon icon={ShieldAlert} size={18} color="warning" /> : null}
          <AppText
            variant="footnote"
            color={kind === 'yonetici' ? 'warning' : 'textSecondary'}
            style={styles.helpText}
          >
            {kind === 'yonetici' ? tr.report.kindManagerHelp : tr.report.kindShareHelp}
          </AppText>
        </View>

        {data.error ? (
          <ErrorState error={data.error} onRetry={() => data.refetch()} />
        ) : !r ? (
          <Skeleton height={300} rounded={radius.lg} />
        ) : (
          <Card style={styles.preview} accessibilityLabel={tr.report.title}>
            <View style={[styles.paperHead, { backgroundColor: colors.heroFrom }]}>
              <AppText variant="caption" color="onHeroMuted">
                {(kind === 'yonetici' ? tr.report.titleManager : tr.report.title).toLocaleUpperCase(
                  'tr-TR',
                )}
              </AppText>
              <AppText variant="title3" color="onHero">
                {r.building.ad}
              </AppText>
              <AppText variant="footnote" color="onHeroMuted">
                {formatPeriod(donem)}
              </AppText>
            </View>
            <View style={styles.paperBody}>
              <Line label={tr.report.balance} value={formatMoney(r.cash.bakiye)} strong />
              <Line label={tr.report.income} value={formatMoney(r.cash.gelir)} />
              <Line label={tr.report.expense} value={formatMoney(r.cash.gider)} />
              <Line
                label={tr.report.duesTitle(formatPeriod(donem))}
                value={
                  r.dues.expected > 0
                    ? tr.report.unitsPaid(r.dues.paidUnits, r.dues.unitCount)
                    : tr.report.noDues
                }
              />
              <Line label={tr.report.expensesTitle} value={String(r.expenses.length)} />
              {kind === 'yonetici' ? (
                <Line label={tr.report.unitsTitle} value={String(r.units?.length ?? 0)} />
              ) : null}
            </View>
          </Card>
        )}
      </KeyboardScreen>
    </>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.line, { borderBottomColor: colors.hairline }]}>
      <AppText variant="subhead" color="textSecondary" style={styles.lineLabel}>
        {label}
      </AppText>
      <AppText variant={strong ? 'headline' : 'subhead'} weight={strong ? '700' : '600'} tabular>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  help: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  helpText: { flex: 1 },
  preview: { padding: 0, overflow: 'hidden' },
  paperHead: { padding: spacing.lg, gap: 2 },
  paperBody: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lineLabel: { flex: 1 },
});
