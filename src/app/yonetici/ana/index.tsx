import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarPlus,
  ChevronRight,
  Clock,
  FilePlus2,
  Megaphone,
  Receipt,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  BuildingSwitchButton,
  Button,
  Card,
  CountUpMoney,
  EmptyState,
  ErrorState,
  HeroCard,
  Icon,
  QuickAction,
  Screen,
  Skeleton,
  UnitStrip,
  useToast,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useCreateMonthlyCharges } from '@/features/cash/api';
import { useManagerDashboard } from '@/features/home/api';
import { TourHost, TourTarget } from '@/features/tour/Tour';
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { radius, spacing, useTheme } from '@/theme';

export default function ManagerHome() {
  const { tur: replay } = useLocalSearchParams<{ tur?: string }>();
  const { building } = useBuilding();
  const q = useManagerDashboard(building?.id);
  const createDues = useCreateMonthlyCharges(building?.id ?? '');
  const toast = useToast();
  const { profile } = useAuth();
  const { colors, scheme } = useTheme();
  const d = q.data;
  const greeting = `${tr.home.greeting(new Date().getHours())}${profile?.ad ? `, ${profile.ad}` : ''}`;

  const header = (
    <Stack.Screen
      options={{ title: building?.ad ?? tr.tabs.home, headerRight: () => <BuildingSwitchButton /> }}
    />
  );

  if (q.isPending) {
    return (
      <Screen>
        {header}
        <Skeleton height={196} rounded={radius.xl} />
        <View style={styles.tiles}>
          <Skeleton height={80} rounded={radius.lg} width="22%" />
          <Skeleton height={80} rounded={radius.lg} width="22%" />
          <Skeleton height={80} rounded={radius.lg} width="22%" />
          <Skeleton height={80} rounded={radius.lg} width="22%" />
        </View>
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

  return (
    <TourHost kind="yonetim" steps={tr.tour.manager} replay={replay === '1'}>
      <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
        {header}
        <AppText variant="subhead" color="textSecondary" style={styles.greeting}>
          {greeting}
        </AppText>
        <TourTarget id="hero">
          <HeroCard>
            <AppText variant="overline" color="onHeroMuted">
              {tr.home.thisMonth(period).toLocaleUpperCase('tr-TR')}
            </AppText>
            {d.hasDuesRun ? (
              <>
                <View style={styles.amountRow}>
                  <CountUpMoney value={d.collected} variant="amount" color="onHero" />
                  <AppText variant="subhead" color="onHeroMuted" tabular>
                    {`/ ${formatMoney(d.expected, { decimals: false })}`}
                  </AppText>
                </View>
                <UnitStrip statuses={d.unitStatuses} />
                <View style={styles.heroFoot}>
                  <AppText variant="footnote" color="onHero" weight="600" tabular>
                    {`${d.paidUnits}/${d.unitCount} daire ödedi`}
                  </AppText>
                  <AppText variant="footnote" color="onHeroMuted" tabular>
                    {d.collected >= d.expected
                      ? tr.home.allPaid
                      : tr.home.expected(
                          formatMoney(d.expected - d.collected, { decimals: false }),
                        )}
                  </AppText>
                </View>
              </>
            ) : (
              <>
                <AppText variant="title3" color="onHero" style={styles.noDues}>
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
        </TourTarget>

        <TourTarget id="quick">
          <View style={styles.quickRow}>
            <QuickAction
              icon={Banknote}
              label={tr.home.recordPayment}
              onPress={() => router.push('/odeme-kaydet')}
            />
            <QuickAction
              icon={Receipt}
              label={tr.home.addExpense}
              onPress={() => router.push('/gider-ekle')}
            />
            <QuickAction
              icon={Megaphone}
              label={tr.home.writeAnnouncement}
              onPress={() => router.push('/duyuru-yaz')}
            />
            <QuickAction
              icon={FilePlus2}
              label={tr.home.addExtra}
              onPress={() => router.push('/ek-borc')}
            />
          </View>
        </TourTarget>

        <TourTarget id="cash">
          <View style={styles.bento}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${tr.home.cash}: ${d.cashBalance != null ? formatMoney(d.cashBalance) : '—'}`}
              onPress={() => router.push('/yonetici/kasa')}
              style={({ pressed }) => [
                styles.cashTile,
                { backgroundColor: scheme === 'dark' ? colors.surfaceMuted : colors.text },
                pressed && { opacity: 0.9 },
              ]}
            >
              <View style={styles.cashIcon}>
                <Icon icon={Wallet} size={18} rawColor="#FFFFFF" />
              </View>
              <View style={styles.flowRows}>
                <FlowRow icon={ArrowDownLeft} label={tr.home.monthIn} value={d.monthIn} />
                <FlowRow icon={ArrowUpRight} label={tr.home.monthOut} value={d.monthOut} />
              </View>
              <View style={styles.cashBottom}>
                <AppText variant="footnote" rawColor="rgba(255,255,255,0.7)">
                  {tr.home.cash}
                </AppText>
                {d.cashBalance != null ? (
                  <CountUpMoney
                    value={d.cashBalance}
                    variant="title2"
                    rawColor="#FFFFFF"
                    adjustsFontSizeToFit
                    numberOfLines={1}
                  />
                ) : (
                  <AppText variant="title2" rawColor="#FFFFFF">
                    —
                  </AppText>
                )}
                <View style={styles.cashLink}>
                  <AppText variant="caption" rawColor="rgba(255,255,255,0.7)">
                    {tr.home.openCash}
                  </AppText>
                  <Icon icon={ChevronRight} size={14} rawColor="rgba(255,255,255,0.7)" />
                </View>
              </View>
            </Pressable>
            <View style={styles.bentoCol}>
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
          </View>
        </TourTarget>

        {d.lastAnnouncement ? (
          <View style={styles.section}>
            <AppText variant="headline" style={styles.sectionTitle}>
              {tr.home.lastAnnouncement}
            </AppText>
            <Card onPress={() => router.push('/yonetici/duyurular')} style={styles.annCard}>
              <View style={[styles.annBar, { backgroundColor: colors.primary }]} />
              <View style={styles.annBody}>
                <View style={styles.annHead}>
                  <Icon icon={Megaphone} size={16} color="primary" />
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
              </View>
            </Card>
          </View>
        ) : null}
      </Screen>
    </TourHost>
  );
}

function FlowRow({ icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <View style={styles.flowRow}>
      <Icon icon={icon} size={14} rawColor="rgba(255,255,255,0.7)" />
      <AppText variant="caption" rawColor="rgba(255,255,255,0.7)" style={styles.flowLabel}>
        {label}
      </AppText>
      <AppText variant="caption" rawColor="#FFFFFF" weight="600" tabular>
        {formatMoney(value, { decimals: false })}
      </AppText>
    </View>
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
      <View style={styles.tileTop}>
        <AppText variant="title1" tabular>
          {value}
        </AppText>
        <View style={[styles.tileIcon, { backgroundColor: bg }]}>
          <Icon icon={icon} size={16} color={fg} />
        </View>
      </View>
      <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
        {label}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  greeting: { marginBottom: spacing.md, marginLeft: spacing.xs },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginTop: spacing.xs,
  },
  heroFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginTop: spacing.xs,
  },
  noDues: { marginTop: spacing.xs, maxWidth: '75%' },
  heroAction: { marginTop: spacing.md, alignSelf: 'flex-start' },
  tiles: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    justifyContent: 'space-between',
  },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  // Dar pencerede (iPad bölünmüş ekran) kasa kartı tam genişliğe geçer, tutar kesilmez.
  bento: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.xl },
  cashTile: {
    flexGrow: 1.1,
    flexBasis: 180,
    borderRadius: radius.lg,
    padding: spacing.lg,
    justifyContent: 'space-between',
    minHeight: 172,
  },
  cashIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cashBottom: { gap: 2 },
  flowRows: { gap: 4, marginVertical: spacing.md },
  flowRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flowLabel: { flex: 1 },
  cashLink: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.xs },
  bentoCol: { flexGrow: 1, flexBasis: 130, gap: spacing.md },
  tile: { flex: 1, gap: spacing.xs, justifyContent: 'space-between', padding: spacing.md + 2 },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tileIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { marginTop: spacing.xxl },
  sectionTitle: { marginLeft: spacing.xs, marginBottom: spacing.sm },
  annCard: { flexDirection: 'row', padding: 0, overflow: 'hidden' },
  annBar: { width: 4 },
  annBody: { flex: 1, padding: spacing.lg, gap: 2 },
  annHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
});
