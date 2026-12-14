import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  Banknote,
  Settings2,
  Smartphone,
  UserPlus,
  UserRound,
  UserRoundX,
} from 'lucide-react-native';
import { Linking, Share, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  Card,
  ErrorState,
  HeaderIconButton,
  LedgerList,
  ListRow,
  ListSection,
  MoneyText,
  Screen,
  SkeletonList,
  useToast,
} from '@/components';
import { usePosters, useSetPostPermission } from '@/features/announcements/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useCancelPayment, useRevertApproval } from '@/features/cash/api';
import { inviteLink, useCancelInvite } from '@/features/invites/api';
import {
  buildLedger,
  isInviteOpen,
  useUnit,
  type Invite,
  type Occupancy,
} from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { showActions, confirm } from '@/lib/actionSheet';
import { formatDate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { spacing } from '@/theme';

export default function UnitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { building } = useBuilding();
  const q = useUnit(id);
  const cancelInvite = useCancelInvite(building?.id ?? '');
  const cancelPayment = useCancelPayment(building?.id ?? '');
  const revertApproval = useRevertApproval(building?.id ?? '');
  const toast = useToast();
  const posters = usePosters(building?.id, true);
  const setPost = useSetPostPermission(building?.id ?? '');
  const u = q.data;

  const header = (
    <Stack.Screen
      options={{
        title: u ? `${tr.common.unit} ${u.ad}` : '',
        headerRight: () =>
          u ? (
            <HeaderIconButton
              icon={Settings2}
              label={tr.units.settings}
              onPress={() => router.push({ pathname: '/daire-ayar', params: { id: u.id } })}
            />
          ) : null,
      }}
    />
  );

  if (q.isPending) {
    return (
      <Screen>
        {header}
        <SkeletonList rows={6} />
      </Screen>
    );
  }
  if (q.error || !u) {
    return (
      <Screen>
        {header}
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  }

  const current = u.occupancies
    .filter((o) => !o.bitis)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  const past = u.occupancies
    .filter((o) => o.bitis)
    .sort((a, b) => (b.bitis ?? '').localeCompare(a.bitis ?? ''));
  const openInvites = u.invites.filter((i) => isInviteOpen(i));
  const inviteFor = (o: Occupancy) => openInvites.find((i) => i.occupancy_id === o.id);
  const newInvites = openInvites.filter((i) => !i.occupancy_id);
  const borc = u.balance?.borc ?? 0;
  const alacak = u.balance?.alacak ?? 0;
  const gecikmis = u.balance?.gecikmis ?? 0;

  const shareInvite = async (i: Invite) => {
    await Share.share({
      message: tr.invite.shareMessage(building?.ad ?? '', u.ad, i.kod, inviteLink(i.kod)),
    }).catch(() => undefined);
  };

  const inviteActions = (i: Invite) =>
    showActions(`${i.ad} ${i.soyad}`.trim() || i.kod, [
      { label: tr.common.share, onPress: () => shareInvite(i) },
      {
        label: tr.invite.copyCode,
        onPress: async () => {
          await Clipboard.setStringAsync(i.kod);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.common.copied);
        },
      },
      {
        label: tr.invite.cancelInvite,
        destructive: true,
        onPress: () =>
          confirm(tr.invite.cancelInvite, i.kod, tr.invite.cancelInvite, () =>
            cancelInvite.mutate(i.kod, { onError: (e) => toast(errorMessage(e)) }),
          ),
      },
    ]);

  const occupantActions = (o: Occupancy) => {
    const inv = inviteFor(o);
    const canPost = !!o.user_id && !!posters.data?.has(o.user_id);
    showActions(`${o.ad} ${o.soyad}`.trim(), [
      ...(o.telefon
        ? [{ label: tr.offline.call, onPress: () => Linking.openURL(`tel:${o.telefon}`) }]
        : []),
      ...(o.user_id
        ? [
            {
              label: canPost ? tr.units.revokePost : tr.units.grantPost,
              onPress: () =>
                setPost.mutate(
                  { userId: o.user_id!, allow: !canPost },
                  {
                    onSuccess: () => toast(canPost ? tr.units.postRevoked : tr.units.postGranted),
                    onError: (e) => toast(errorMessage(e)),
                  },
                ),
            },
          ]
        : inv
          ? [{ label: tr.common.share, onPress: () => shareInvite(inv) }]
          : [
              {
                label: tr.units.connectApp,
                onPress: () =>
                  router.push({
                    pathname: '/davet-olustur',
                    params: { unit: u.id, occupancy: o.id, ad: o.ad, soyad: o.soyad, tip: o.tip },
                  }),
              },
            ]),
      {
        label: tr.units.moveOut,
        destructive: true,
        onPress: () =>
          router.push({
            pathname: '/tasindi',
            params: { occupancy: o.id, name: `${o.ad} ${o.soyad}`.trim() },
          }),
      },
    ]);
  };

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      {header}
      <Card style={styles.balance}>
        <AppText variant="footnote" color="textSecondary" weight="600">
          {tr.units.balance.toLocaleUpperCase('tr-TR')}
        </AppText>
        {borc > 0 ? (
          <MoneyText kurus={borc} variant="amount" color={gecikmis > 0 ? 'danger' : 'text'} />
        ) : (
          <AppText variant="title2">{tr.units.noDebt}</AppText>
        )}
        <View style={styles.balanceFoot}>
          <Badge
            status={
              gecikmis > 0 ? 'gecikti' : borc > 0 ? 'bekliyor' : alacak > 0 ? 'alacakli' : 'odendi'
            }
          />
          {alacak > 0 ? (
            <AppText variant="footnote" color="success" tabular>
              {`${tr.units.credit}: `}
              <MoneyText kurus={alacak} variant="footnote" color="success" />
            </AppText>
          ) : null}
          {u.aidat_tutari != null ? (
            <AppText variant="footnote" color="textSecondary">
              {`${tr.units.dues}: `}
              <MoneyText
                kurus={u.aidat_tutari}
                variant="footnote"
                color="textSecondary"
                decimals={false}
              />
            </AppText>
          ) : null}
        </View>
      </Card>

      <ListSection header={tr.units.residents}>
        {current.map((o) => {
          const inv = inviteFor(o);
          return (
            <ListRow
              key={o.id}
              icon={UserRound}
              title={`${o.ad} ${o.soyad}`.trim()}
              subtitle={[
                tr.occupancyType[o.tip],
                o.user_id
                  ? tr.units.appUser
                  : inv
                    ? tr.units.pendingInvite(inv.kod)
                    : tr.units.offlineUser,
                tr.units.since(formatDate(o.baslangic)),
                o.telefon,
                o.user_id && posters.data?.has(o.user_id) ? tr.units.canPost : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={() => occupantActions(o)}
            />
          );
        })}
        {newInvites.map((i) => (
          <ListRow
            key={i.kod}
            icon={Smartphone}
            iconColor="warning"
            iconBg="warningSoft"
            title={`${i.ad} ${i.soyad}`.trim()}
            subtitle={`${tr.occupancyType[i.tip]} · ${tr.units.pendingInvite(i.kod)}`}
            onPress={() => inviteActions(i)}
          />
        ))}
        <ListRow
          icon={UserPlus}
          title={current.length ? tr.units.inviteNewResident : tr.units.inviteResident}
          titleColor="link"
          onPress={() => router.push({ pathname: '/davet-olustur', params: { unit: u.id } })}
          chevron={false}
          testID="invite-resident"
        />
        <ListRow
          icon={UserRoundX}
          title={tr.units.addOffline}
          titleColor="link"
          onPress={() => router.push({ pathname: '/sakin-ekle', params: { unit: u.id } })}
          chevron={false}
        />
      </ListSection>

      <Button
        title={tr.payment.title}
        icon={Banknote}
        onPress={() => router.push({ pathname: '/odeme-kaydet', params: { unit: u.id } })}
        style={styles.payBtn}
      />
      <LedgerList
        header={tr.units.ledger}
        entries={buildLedger(u)}
        canPressPayment={(p) => p.durum === 'onaylandi' || p.durum === 'onay_bekliyor'}
        onPaymentPress={(p) =>
          p.durum === 'onay_bekliyor'
            ? router.push({ pathname: '/dekont-incele', params: { id: p.id } })
            : showActions(`${formatMoney(p.tutar)} · ${formatDate(p.tarih)}`, [
                ...(p.dekont_url
                  ? [
                      {
                        label: tr.review.open,
                        onPress: () =>
                          router.push({ pathname: '/dekont-incele', params: { id: p.id } }),
                      },
                    ]
                  : []),
                {
                  label: tr.payment.edit,
                  onPress: () =>
                    router.push({
                      pathname: '/odeme-duzelt',
                      params: { unit: u.id, payment: p.id },
                    }),
                },
                ...(p.karar_veren && p.kaydeden !== p.karar_veren
                  ? [
                      {
                        label: tr.payment.revert,
                        onPress: () =>
                          confirm(tr.payment.revert, tr.payment.revertBody, tr.payment.revert, () =>
                            revertApproval.mutate(p.id, {
                              onSuccess: () => toast(tr.payment.reverted),
                              onError: (e) => toast(errorMessage(e)),
                            }),
                          ),
                      },
                    ]
                  : []),
                {
                  label: tr.payment.cancel,
                  destructive: true,
                  onPress: () =>
                    confirm(tr.payment.cancel, tr.payment.cancelBody, tr.payment.cancel, () =>
                      cancelPayment.mutate(p.id, {
                        onSuccess: () => toast(tr.payment.cancelled),
                        onError: (e) => toast(errorMessage(e)),
                      }),
                    ),
                },
              ])
        }
      />

      {past.length ? (
        <ListSection header={tr.units.pastResidents}>
          {past.map((o) => (
            <ListRow
              key={o.id}
              title={`${o.ad} ${o.soyad}`.trim()}
              subtitle={`${tr.occupancyType[o.tip]} · ${tr.units.range(formatDate(o.baslangic), formatDate(o.bitis ?? ''))}`}
            />
          ))}
        </ListSection>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { marginBottom: spacing.xxl, gap: spacing.xs },
  payBtn: { marginBottom: spacing.xxl },
  balanceFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
    marginTop: spacing.xs,
  },
});
