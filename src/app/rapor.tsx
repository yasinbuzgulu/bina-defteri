import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileText,
  LayoutGrid,
  ScrollText,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorState,
  Icon,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  Skeleton,
  SwitchRow,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { MonthSwitcher } from '@/features/cash/CashMonthCard';
import { buildAnnual, buildAnnualHtml } from '@/features/report/annual';
import {
  residentNames,
  useOpenCharges,
  useReportData,
  useYearCash,
  useYearCharges,
} from '@/features/report/api';
import { buildDebtors, buildDebtorsHtml } from '@/features/report/debtors';
import type { ReportKind } from '@/features/report/html';
import { pdfFileName } from '@/features/report/layout';
import {
  buildDuesMatrix,
  buildMatrixHtml,
  CELL_MARK,
  type CellStatus,
} from '@/features/report/matrix';
import { shareHtmlPdf, shareReportPdf } from '@/features/report/share';
import { buildStatement, buildStatementHtml } from '@/features/report/statement';
import { useUnit, useUnits } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { currentPeriod, formatPeriod, isValidPeriod, toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { maskName } from '@/lib/privacy';
import { hitSlop, minTouch, radius, spacing, useTheme } from '@/theme';

type ReportType = 'aylik' | 'cizelge' | 'borclular' | 'ekstre' | 'yillik';

const TYPES: { value: ReportType; icon: LucideIcon; personal: boolean }[] = [
  { value: 'aylik', icon: FileText, personal: false },
  { value: 'cizelge', icon: LayoutGrid, personal: true },
  { value: 'borclular', icon: CircleAlert, personal: true },
  { value: 'ekstre', icon: ScrollText, personal: true },
  { value: 'yillik', icon: CalendarRange, personal: false },
];

type Ready = {
  build: () => { html: string; fileName: string; title: string; landscape?: boolean };
  period: string;
  lines: { label: string; value: string; strong?: boolean }[];
  extra?: ReactNode;
};

export default function ReportScreen() {
  const { building, isManager } = useBuilding();
  const params = useLocalSearchParams<{ donem?: string }>();
  const [type, setType] = useState<ReportType>('aylik');
  const [donem, setDonem] = useState(
    params.donem && isValidPeriod(params.donem) ? params.donem : currentPeriod(),
  );
  const thisYear = Number(currentPeriod().slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [kind, setKind] = useState<ReportKind>('paylasim');
  const [unitId, setUnitId] = useState<string | null>(null);
  const [hideNames, setHideNames] = useState(true);
  const [busy, setBusy] = useState(false);
  const { colors } = useTheme();
  const toast = useToast();

  const b = building ?? null;
  const monthly = useReportData(b, donem, kind);
  const units = useUnits(b?.id);
  const yearCharges = useYearCharges(b?.id, year);
  const openCharges = useOpenCharges(b?.id, type === 'borclular');
  const yearCash = useYearCash(b?.id, year, type === 'yillik');
  const selectedUnitId = unitId ?? (units.data?.length === 1 ? units.data[0].id : null);
  const unit = useUnit(type === 'ekstre' ? (selectedUnitId ?? undefined) : undefined);

  const unitRows = useMemo(
    () =>
      (units.data ?? []).map((u) => ({
        id: u.id,
        ad: u.ad,
        residents: hideNames ? maskName(residentNames(u)) : residentNames(u),
      })),
    [units.data, hideNames],
  );

  const t = tr.report;
  const header = b ? { ad: b.ad, adres: b.adres } : { ad: '' };
  let ready: Ready | null = null;
  let error: unknown = null;
  let retry: () => unknown = () => undefined;

  if (type === 'aylik') {
    error = monthly.error;
    retry = monthly.refetch;
    const r = monthly.input;
    if (r) {
      ready = {
        build: () => ({ html: '', fileName: '', title: '' }),
        period: formatPeriod(donem),
        lines: [
          { label: t.balance, value: formatMoney(r.cash.bakiye), strong: true },
          { label: t.income, value: formatMoney(r.cash.gelir) },
          { label: t.expense, value: formatMoney(r.cash.gider) },
          {
            label: t.duesTitle(formatPeriod(donem)),
            value: r.dues.expected > 0 ? t.unitsPaid(r.dues.paidUnits, r.dues.unitCount) : t.noDues,
          },
          { label: t.expensesTitle, value: String(r.expenses.length) },
          ...(kind === 'yonetici'
            ? [{ label: t.unitsTitle, value: String(r.units?.length ?? 0) }]
            : []),
        ],
      };
    }
  } else if (type === 'cizelge') {
    error = units.error ?? yearCharges.error;
    retry = () => Promise.all([units.refetch(), yearCharges.refetch()]);
    if (b && units.data && yearCharges.data) {
      const matrix = buildDuesMatrix({
        units: unitRows,
        charges: yearCharges.data,
        year,
        today: toISODate(),
      });
      ready = {
        build: () => ({
          html: buildMatrixHtml({ building: header, matrix, generatedAt: new Date() }),
          fileName: pdfFileName(b.ad, String(year), 'aidat-cizelgesi'),
          title: t.matrixTitle(year),
          landscape: true,
        }),
        period: String(year),
        lines: [
          { label: t.yearCollected, value: formatMoney(matrix.totals.paid), strong: true },
          { label: t.yearOutstanding, value: formatMoney(matrix.totals.remaining) },
          {
            label: t.collectionRate,
            value: matrix.totals.rate === null ? '–' : `%${matrix.totals.rate}`,
          },
        ],
        extra: (
          <MiniMatrix
            label={t.matrixTitle(year)}
            rows={matrix.rows.map((r) => ({ unit: r.unit, cells: r.cells.map((c) => c.status) }))}
          />
        ),
      };
    }
  } else if (type === 'borclular') {
    error = units.error ?? openCharges.error;
    retry = () => Promise.all([units.refetch(), openCharges.refetch()]);
    if (b && units.data && openCharges.data) {
      const rows = buildDebtors({ units: unitRows, charges: openCharges.data, today: toISODate() });
      const total = rows.reduce((s, r) => s + r.total, 0);
      const overdue = rows.reduce((s, r) => s + r.overdue, 0);
      ready = {
        build: () => ({
          html: buildDebtorsHtml({ building: header, rows, generatedAt: new Date() }),
          fileName: pdfFileName(b.ad, toISODate(), 'borclu-listesi'),
          title: t.types.borclular.title,
        }),
        period: t.asOf(formatPeriod(currentPeriod())),
        lines: [
          { label: t.preview.debtors, value: String(rows.length), strong: true },
          { label: t.totalDebt, value: formatMoney(total) },
          { label: t.colOverdue, value: formatMoney(overdue) },
        ],
      };
    }
  } else if (type === 'ekstre') {
    error = units.error ?? unit.error;
    retry = () => Promise.all([units.refetch(), unit.refetch()]);
    const u = unit.data;
    if (b && u && u.id === selectedUnitId) {
      const statement = buildStatement({
        charges: u.charges.map((c) => ({
          donem: c.donem ?? '',
          tip: c.tip ?? 'aidat',
          aciklama: c.aciklama,
          tutar: c.tutar ?? 0,
          son_odeme: c.son_odeme ?? '',
          iptal_at: c.iptal_at,
        })),
        payments: u.payments,
      });
      const info = { ad: u.ad, residents: residentNames(u) };
      ready = {
        build: () => ({
          html: buildStatementHtml({
            building: header,
            unit: info,
            statement,
            generatedAt: new Date(),
          }),
          fileName: pdfFileName(b.ad, `daire ${u.ad}`, 'ekstre'),
          title: t.unitLabel(u.ad),
        }),
        period: t.unitLabel(u.ad),
        lines: [
          { label: t.preview.movements, value: String(statement.lines.length), strong: true },
          { label: t.totalPaid, value: formatMoney(statement.paid) },
          {
            label: statement.balance >= 0 ? t.currentDebt : t.currentCredit,
            value: formatMoney(Math.abs(statement.balance)),
          },
        ],
      };
    }
  } else {
    error = yearCash.error ?? yearCharges.error;
    retry = () => Promise.all([yearCash.refetch(), yearCharges.refetch()]);
    if (b && yearCash.data && yearCharges.data) {
      const annual = buildAnnual(yearCash.data, yearCharges.data);
      ready = {
        build: () => ({
          html: buildAnnualHtml({ building: header, year, annual, generatedAt: new Date() }),
          fileName: pdfFileName(b.ad, String(year), 'faaliyet-raporu'),
          title: t.types.yillik.title,
        }),
        period: String(year),
        lines: [
          { label: t.preview.months, value: String(annual.months.length), strong: true },
          { label: t.yearIncome, value: formatMoney(annual.income) },
          { label: t.yearExpense, value: formatMoney(annual.expense) },
          { label: t.closingBalance, value: formatMoney(annual.closing) },
        ],
      };
    }
  }

  const create = async () => {
    if (!ready) return;
    setBusy(true);
    try {
      if (type === 'aylik' && monthly.input)
        await shareReportPdf(
          hideNames && monthly.input.units
            ? {
                ...monthly.input,
                units: monthly.input.units.map((u) => ({ ...u, residents: maskName(u.residents) })),
              }
            : monthly.input,
        );
      else await shareHtmlPdf(ready.build());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (e) {
      toast(`${t.failed}: ${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  };

  if (!isManager) {
    return (
      <>
        <ModalCancel />
        <EmptyState icon={FileText} title={t.managerOnly} />
      </>
    );
  }

  const personal =
    type === 'aylik' ? kind === 'yonetici' : TYPES.find((x) => x.value === type)!.personal;
  const help =
    type === 'aylik' ? (kind === 'yonetici' ? t.kindManagerHelp : t.kindShareHelp) : t.help[type];
  const needsUnit = type === 'ekstre' && !selectedUnitId;
  const docTitle =
    type === 'aylik' ? (kind === 'yonetici' ? t.titleManager : t.title) : t.types[type].title;

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={t.create}
            icon={FileText}
            onPress={create}
            loading={busy}
            disabled={!ready}
          />
        }
      >
        <AppText variant="overline" color="textSecondary" style={styles.overline}>
          {t.typeLabel.toLocaleUpperCase('tr-TR')}
        </AppText>
        <View style={styles.grid} accessibilityRole="radiogroup">
          {TYPES.map((x) => (
            <TypeTile
              key={x.value}
              icon={x.icon}
              title={t.types[x.value].title}
              desc={t.types[x.value].desc}
              personal={x.personal}
              selected={type === x.value}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setType(x.value);
              }}
            />
          ))}
        </View>

        <View style={styles.controls}>
          {type === 'aylik' ? (
            <>
              <MonthSwitcher donem={donem} onChange={setDonem} />
              <SegmentedControl<ReportKind>
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'paylasim', label: t.kindShare },
                  { value: 'yonetici', label: t.kindManager },
                ]}
              />
            </>
          ) : type === 'cizelge' || type === 'yillik' ? (
            <YearSwitcher year={year} max={thisYear} onChange={setYear} />
          ) : type === 'ekstre' ? (
            units.data ? (
              <ChipGroup
                label={t.chooseUnit}
                options={units.data.map((u) => ({ value: u.id, label: t.unitLabel(u.ad) }))}
                value={selectedUnitId}
                onChange={setUnitId}
              />
            ) : (
              <Skeleton height={44} rounded={radius.md} />
            )
          ) : null}
          {type === 'cizelge' ||
          type === 'borclular' ||
          (type === 'aylik' && kind === 'yonetici') ? (
            <SwitchRow
              title={t.hideNames}
              subtitle={t.hideNamesHelp}
              value={hideNames}
              onChange={setHideNames}
              isLast
            />
          ) : null}
        </View>

        <View
          style={[
            styles.help,
            { backgroundColor: personal ? colors.warningSoft : colors.surfaceMuted },
          ]}
        >
          {personal ? <Icon icon={ShieldAlert} size={18} color="warning" /> : null}
          <AppText
            variant="footnote"
            color={personal ? 'warning' : 'textSecondary'}
            style={styles.helpText}
          >
            {help}
          </AppText>
        </View>

        {error ? (
          <ErrorState error={error} onRetry={() => retry()} />
        ) : needsUnit ? null : !ready ? (
          <Skeleton height={300} rounded={radius.lg} />
        ) : (
          <Card style={styles.preview} accessibilityLabel={docTitle}>
            <View style={[styles.paperHead, { backgroundColor: colors.heroFrom }]}>
              <AppText variant="caption" color="onHeroMuted">
                {docTitle.toLocaleUpperCase('tr-TR')}
              </AppText>
              <AppText variant="title3" color="onHero">
                {b?.ad}
              </AppText>
              <AppText variant="footnote" color="onHeroMuted">
                {ready.period}
              </AppText>
            </View>
            <View style={styles.paperBody}>
              {ready.lines.map((l) => (
                <Line key={l.label} {...l} />
              ))}
              {ready.extra}
            </View>
          </Card>
        )}
      </KeyboardScreen>
    </>
  );
}

function TypeTile(p: {
  icon: LucideIcon;
  title: string;
  desc: string;
  personal: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={p.title}
      accessibilityHint={p.desc}
      accessibilityState={{ selected: p.selected }}
      onPress={p.onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: p.selected ? colors.surface : colors.surfaceMuted,
          borderColor: p.selected ? colors.primary : 'transparent',
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.tileTop}>
        <Icon icon={p.icon} size={20} color={p.selected ? 'primary' : 'textSecondary'} />
        {p.personal ? (
          <View style={[styles.badge, { backgroundColor: colors.warningSoft }]}>
            <AppText variant="caption" color="warning" weight="600">
              {tr.report.personalBadge}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="subhead" weight="600">
        {p.title}
      </AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={2}>
        {p.desc}
      </AppText>
    </Pressable>
  );
}

function YearSwitcher({
  year,
  max,
  onChange,
}: {
  year: number;
  max: number;
  onChange: (y: number) => void;
}) {
  const canNext = year < max;
  const go = (d: number) => {
    Haptics.selectionAsync().catch(() => undefined);
    onChange(year + d);
  };
  return (
    <View style={styles.switcher}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr.report.prevYear}
        hitSlop={hitSlop}
        onPress={() => go(-1)}
        style={styles.arrow}
      >
        <Icon icon={ChevronLeft} size={22} color="primary" />
      </Pressable>
      <AppText variant="headline" style={styles.year} accessibilityRole="header">
        {String(year)}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr.report.nextYear}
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

function MiniMatrix({
  label,
  rows,
}: {
  label: string;
  rows: { unit: string; cells: CellStatus[] }[];
}) {
  const { colors } = useTheme();
  const bg: Record<CellStatus, string> = {
    odendi: colors.successSoft,
    kismi: colors.warningSoft,
    gecikti: colors.dangerSoft,
    bekliyor: colors.surfaceMuted,
    yok: 'transparent',
  };
  const fg: Record<CellStatus, 'success' | 'warning' | 'danger' | 'textTertiary'> = {
    odendi: 'success',
    kismi: 'warning',
    gecikti: 'danger',
    bekliyor: 'textTertiary',
    yok: 'textTertiary',
  };
  const shown = rows.slice(0, 12);
  return (
    <View style={styles.mini} accessible accessibilityLabel={label}>
      {shown.map((r) => (
        <View key={r.unit} style={styles.miniRow}>
          <AppText variant="caption" weight="600" style={styles.miniUnit} numberOfLines={1}>
            {r.unit}
          </AppText>
          {r.cells.map((s, k) => (
            <View key={k} style={[styles.miniCell, { backgroundColor: bg[s] }]}>
              <AppText variant="caption" color={fg[s]} style={styles.miniMark}>
                {CELL_MARK[s]}
              </AppText>
            </View>
          ))}
        </View>
      ))}
      {rows.length > shown.length ? (
        <AppText variant="caption" color="textSecondary">
          +{rows.length - shown.length} {tr.report.preview.units}
        </AppText>
      ) : null}
    </View>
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
  overline: { marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    minHeight: minTouch,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 4,
  },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  controls: { marginTop: spacing.lg },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  arrow: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
  year: { flex: 1, textAlign: 'center' },
  help: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.sm,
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
  mini: { gap: 3, paddingVertical: spacing.md },
  miniRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  miniUnit: { width: 28 },
  miniCell: {
    flex: 1,
    height: 18,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniMark: { fontSize: 10, lineHeight: 12 },
});
