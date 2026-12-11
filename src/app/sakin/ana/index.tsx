import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Copy, DoorClosed, History, Megaphone, Wallet } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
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
  chargeTitle,
  useToast,
} from '@/components';
import { formatIban } from '@/features/building/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useResidentHome } from '@/features/home/api';
import { TourHost, TourTarget } from '@/features/tour/Tour';
import { tr } from '@/i18n/tr';
import { formatDate, toISODate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { minTouch, radius, spacing, useTheme } from '@/theme';

export default function ResidentHome() {
  const { tur: replay } = useLocalSearchParams<{ tur?: string }>();
  const { userId, profile } = useAuth();
  const { building } = useBuilding();
  const q = useResidentHome(building?.id, userId);
  const toast = useToast();
  const { colors } = useTheme();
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
        <Skeleton height={180} rounded={radius.xl} />
        <View style={{ height: spacing.lg }} />
        <Skeleton height={96} rounded={radius.lg} />
      </Screen>
    );
  }
  if (q.error) {
    return (
      <Screen>
        {header}
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  }
  if (!d) {
    return (
      <Screen>
        {header}
        <EmptyState icon={DoorClosed} title={tr.home.noUnitTitle} body={tr.home.noUnitBody} />
      </Screen>
    );
  }

  const borc = d.balance?.borc ?? 0;
  const gecikmis = d.balance?.gecikmis ?? 0;
  const next = d.openCharges[0];
  const today = toISODate();
  const late = gecikmis > 0;
  const pendingTotal = d.pendingPayments.reduce((s, p) => s + p.tutar, 0);
  const hour = new Date().getHours();

  const copyIban = async () => {
    if (!building?.iban) return;
    await Clipboard.setStringAsync(building.iban);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    toast(tr.home.ibanCopied);
  };

  return (
    <TourHost kind="sakin" steps={tr.tour.resident} replay={replay === '1'}>
      <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
        {header}
        <AppText variant="subhead" color="textSecondary" style={styles.greeting}>
          {`${tr.home.greeting(hour)}${profile?.ad ? `, ${profile.ad}` : ''} · ${tr.home.myUnit(d.occupancy.unit.ad)}`}
        </AppText>

        <TourTarget id="hero">
          <HeroCard>
            {borc > 0 ? (
              <AppText variant="overline" color="onHeroMuted">
                {tr.home.myDebt.toLocaleUpperCase('tr-TR')}
              </AppText>
            ) : null}
            {borc > 0 ? (
              <>
                <CountUpMoney
                  value={borc}
                  decimals
                  variant="amount"
                  color="onHero"
                  accessibilityLabel={formatMoney(borc).replace('₺', 'lira')}
                />
                {next ? (
                  <AppText variant="subhead" color="onHeroMuted">
                    {late
                      ? tr.home.overdueSince(
                          formatDate(d.balance?.en_eski_son_odeme ?? next.son_odeme ?? today),
                        )
                      : tr.home.dueOn(formatDate(next.son_odeme ?? today))}
                  </AppText>
                ) : null}
                <View style={styles.heroBadge}>
                  <Badge status={late ? 'gecikti' : 'bekliyor'} />
                </View>
                <View style={styles.heroAction}>
                  <Button
                    title={tr.home.iPaid}
                    onPress={() => router.push('/odedim')}
                    testID="i-paid"
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.okIcon}>
                  <Icon icon={CheckCircle2} size={26} rawColor="#FFFFFF" />
                </View>
                <AppText variant="title1" color="onHero" style={styles.okTitle}>
                  {tr.home.noDebtTitle}
                </AppText>
                <AppText variant="subhead" color="onHeroMuted">
                  {tr.home.noDebtBody}
                </AppText>
              </>
            )}
          </HeroCard>
        </TourTarget>

        {pendingTotal > 0 ? (
          <Card style={[styles.notice, { backgroundColor: colors.warningSoft }]}>
            <AppText variant="subhead" color="warning">
              {tr.home.waitingApproval(formatMoney(pendingTotal))}
            </AppText>
          </Card>
        ) : null}

        <TourTarget id="quick">
          <View style={styles.quickRow}>
            <QuickAction
              icon={History}
              label={tr.tabs.history}
              onPress={() => router.push('/sakin/gecmis')}
            />
            {building?.sakin_kasa_gorur ? (
              <QuickAction
                icon={Wallet}
                label={tr.home.cashShort}
                onPress={() => router.push('/sakin/ana/kasa')}
              />
            ) : null}
            <QuickAction
              icon={Megaphone}
              label={tr.tabs.announcements}
              onPress={() => router.push('/sakin/duyurular')}
            />
          </View>
        </TourTarget>

        {d.openCharges.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="headline" style={styles.sectionTitle}>
              {tr.home.openItems}
            </AppText>
            <Card padded={false}>
              {d.openCharges.slice(0, 4).map((c, i, arr) => (
                <View
                  key={c.id}
                  style={[
                    styles.item,
                    i < arr.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.itemText}>
                    <AppText variant="body">{chargeTitle(c)}</AppText>
                    <AppText variant="footnote" color="textSecondary">
                      {tr.home.dueOn(formatDate(c.son_odeme ?? today))}
                    </AppText>
                  </View>
                  <AppText
                    variant="subhead"
                    weight="600"
                    tabular
                    color={(c.son_odeme ?? '') < today ? 'danger' : 'text'}
                  >
                    {formatMoney(c.kalan ?? 0)}
                  </AppText>
                </View>
              ))}
            </Card>
          </View>
        ) : null}

        {building?.iban ? (
          <View style={styles.section}>
            <AppText variant="headline" style={styles.sectionTitle}>
              {tr.home.ibanTitle}
            </AppText>
            <Card>
              {building.iban_alici ? (
                <AppText variant="footnote" color="textSecondary">
                  {building.iban_alici}
                </AppText>
              ) : null}
              <View style={styles.ibanRow}>
                <AppText variant="callout" tabular selectable style={styles.iban}>
                  {formatIban(building.iban)}
                </AppText>
                <Pressable
                  onPress={copyIban}
                  accessibilityRole="button"
                  accessibilityLabel={tr.home.copyIban}
                  style={[styles.copy, { backgroundColor: colors.surfaceMuted }]}
                >
                  <Icon icon={Copy} size={18} color="primary" />
                  <AppText variant="subhead" weight="600" color="primary">
                    {tr.common.copy}
                  </AppText>
                </Pressable>
              </View>
            </Card>
          </View>
        ) : null}

        {d.lastAnnouncement ? (
          <View style={styles.section}>
            <AppText variant="headline" style={styles.sectionTitle}>
              {tr.home.lastAnnouncement}
            </AppText>
            <Card onPress={() => router.push('/sakin/duyurular')} style={styles.annCard}>
              <View style={[styles.annBar, { backgroundColor: colors.primary }]} />
              <View style={styles.annBody}>
                <View style={styles.annHead}>
                  <Icon icon={Megaphone} size={18} color="primary" />
                  <AppText variant="footnote" color="textTertiary">
                    {formatDate(d.lastAnnouncement.created_at)}
                  </AppText>
                  {d.lastAnnouncement.onemli ? (
                    <Badge status="gecikti" label={tr.announcements.important} />
                  ) : null}
                </View>
                <AppText variant="headline" numberOfLines={2}>
                  {d.lastAnnouncement.baslik}
                </AppText>
                <AppText variant="subhead" color="textSecondary" numberOfLines={3}>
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

const styles = StyleSheet.create({
  greeting: { marginBottom: spacing.md, marginLeft: spacing.xs },
  heroBadge: { flexDirection: 'row', marginTop: spacing.xs },
  heroAction: { marginTop: spacing.md },
  notice: { marginTop: spacing.lg },
  section: { marginTop: spacing.xxl },
  sectionTitle: { marginLeft: spacing.xs, marginBottom: spacing.sm },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  okIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  okTitle: { marginTop: spacing.sm },
  annCard: { flexDirection: 'row', padding: 0, overflow: 'hidden' },
  annBar: { width: 4 },
  annBody: { flex: 1, padding: spacing.lg, gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  itemText: { flex: 1, gap: 2 },
  ibanRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  iban: { flex: 1 },
  copy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    minHeight: minTouch,
    borderRadius: radius.sm + 2,
  },
  annHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
});
