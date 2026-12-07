import { router, Stack } from 'expo-router';
import {
  AlertCircle,
  Banknote,
  Building2,
  CalendarPlus,
  Clock,
  FilePlus2,
  Megaphone,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  BuildingSwitchButton,
  Button,
  Card,
  EmptyState,
  ErrorState,
  HeroCard,
  HeroProgress,
  Icon,
  Screen,
  Skeleton,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useCreateMonthlyCharges } from '@/features/cash/api';
import { useManagerDashboard } from '@/features/home/api';
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { radius, spacing, useTheme } from '@/theme';

/** DB-01 (iskelet): yöneticinin bu ayki tahsilat özeti ve bekleyen işleri. */
export default function ManagerHome() {
  const { building } = useBuilding();
  const q = useManagerDashboard(building?.id);
  const createDues = useCreateMonthlyCharges(building?.id ?? '');
  const toast = useToast();
  const d = q.data;

  const header = (
    <Stack.Screen
      options={{ title: building?.ad ?? tr.tabs.home, headerRight: () => <BuildingSwitchButton /> }}
    />
  );

  if (q.isPending) {
    return (
      <Screen>
        {header}
        <Skeleton height={168} rounded={radius.lg} />
        <View style={styles.tiles}>
          <Skeleton height={92} rounded={radius.lg} width="48%" />
          <Skeleton height={92} rounded={radius.lg} width="48%" />
        </View>
      </Screen>
    );
  }
  if (q.error || !d) {
    return (
      <Screen>
        {header}
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  }

  if (d.unitCount === 0) {
    return (
      <Screen>
        {header}
        <EmptyState
          icon={Building2}
          title={tr.home.setupUnits}
          body={tr.units.emptyBody}
          actionTitle={tr.units.emptyAction}
          onAction={() => router.push('/daire-ekle')}
        />
      </Screen>
    );
  }

  const period = formatPeriod(d.donem);
  const ratio = d.expected > 0 ? d.collected / d.expected : 0;

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      {header}
      <HeroCard>
        <AppText variant="overline" color="onHeroMuted">
          {tr.home.thisMonth(period).toLocaleUpperCase('tr-TR')}
        </AppText>
        {d.hasDuesRun ? (
          <>
            <View style={styles.amountRow}>
              <AppText variant="amount" color="onHero" tabular>
                {formatMoney(d.collected, { decimals: false })}
              </AppText>
              <AppText variant="subhead" color="onHeroMuted">
                {tr.home.collected}
              </AppText>
            </View>
            <HeroProgress value={ratio} />
            <View style={styles.heroFoot}>
              <AppText variant="footnote" color="onHeroMuted" tabular>
                {`${d.paidUnits}/${d.unitCount} daire ödedi`}
              </AppText>
              <AppText variant="footnote" color="onHeroMuted" tabular>
                {d.collected >= d.expected
                  ? tr.home.allPaid
                  : tr.home.expected(formatMoney(d.expected - d.collected, { decimals: false }))}
              </AppText>
            </View>
          </>
        ) : (
          <>
            <AppText variant="title3" color="onHero">
              {tr.home.noDuesYet(period)}
            </AppText>
            <View style={styles.heroAction}>
              <Button
                title={tr.home.createDues}
                icon={CalendarPlus}
                loading={createDues.isPending}
                haptic
                onPress={() =>
                  createDues.mutate(d.donem, {
                    onSuccess: (n) => toast(`${n} daireye aidat yazıldı`),
                    onError: (e) => toast(errorMessage(e)),
                  })
                }
              />
            </View>
          </>
        )}
      </HeroCard>

      <View style={styles.tiles}>
        <StatTile
          icon={Clock}
          label={tr.home.pending}
          value={d.pendingPayments}
          tone={d.pendingPayments > 0 ? 'warning' : 'neutral'}
          onPress={() => router.push('/yonetici/kasa')}
        />
        <StatTile
          icon={AlertCircle}
          label={tr.home.late}
          value={d.lateUnits}
          tone={d.lateUnits > 0 ? 'danger' : 'neutral'}
          onPress={() =>
            router.push({ pathname: '/yonetici/daireler', params: { filtre: 'borclu' } })
          }
        />
      </View>

      <View style={styles.quickRow}>
        <Button
          title={tr.home.recordPayment}
          icon={Banknote}
          variant="tinted"
          size="medium"
          onPress={() => router.push('/odeme-kaydet')}
          style={styles.quick}
        />
        <Button
          title={tr.home.addExtra}
          icon={FilePlus2}
          variant="tinted"
          size="medium"
          onPress={() => router.push('/ek-borc')}
          style={styles.quick}
        />
      </View>

      {d.lastAnnouncement ? (
        <View style={styles.section}>
          <AppText
            variant="footnote"
            color="textSecondary"
            weight="600"
            style={styles.sectionTitle}
          >
            {tr.home.lastAnnouncement.toLocaleUpperCase('tr-TR')}
          </AppText>
          <Card onPress={() => router.push('/yonetici/duyurular')}>
            <View style={styles.annHead}>
              <Icon icon={Megaphone} size={18} color="primary" />
              <AppText variant="footnote" color="textTertiary">
                {formatDate(d.lastAnnouncement.created_at)}
              </AppText>
            </View>
            <AppText variant="headline" numberOfLines={2}>
              {d.lastAnnouncement.baslik}
            </AppText>
            <AppText variant="subhead" color="textSecondary" numberOfLines={2}>
              {d.lastAnnouncement.metin}
            </AppText>
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

function StatTile({
  icon,
  label,
  value,
  tone,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: 'warning' | 'danger' | 'neutral';
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const fg = tone === 'warning' ? 'warning' : tone === 'danger' ? 'danger' : 'textTertiary';
  const bg =
    tone === 'warning'
      ? colors.warningSoft
      : tone === 'danger'
        ? colors.dangerSoft
        : colors.surfaceMuted;
  return (
    <Card style={styles.tile} onPress={onPress} accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.tileIcon, { backgroundColor: bg }]}>
        <Icon icon={icon} size={18} color={fg} />
      </View>
      <AppText variant="title1" tabular>
        {value}
      </AppText>
      <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
        {label}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' },
  heroFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  heroAction: { marginTop: spacing.md },
  tiles: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    justifyContent: 'space-between',
  },
  tile: { flex: 1, gap: spacing.xs },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  quickRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  quick: { flex: 1 },
  section: { marginTop: spacing.xxl },
  sectionTitle: { marginLeft: spacing.lg, marginBottom: spacing.sm, letterSpacing: 0.3 },
  annHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
});
