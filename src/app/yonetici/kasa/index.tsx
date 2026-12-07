import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowDownLeft, Plus, Receipt } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  ErrorState,
  HeaderIconButton,
  ListRow,
  ListSection,
  MoneyText,
  Screen,
  SkeletonList,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import {
  receiptUrl,
  useApprovePayment,
  useCashSummary,
  useRejectPayment,
  type PendingPayment,
} from '@/features/cash/api';
import { tr } from '@/i18n/tr';
import { askText } from '@/lib/actionSheet';
import { formatDate, formatPeriod } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { spacing, useTheme } from '@/theme';

/** Kasa: bu ayın gelir-gideri, kasa bakiyesi, onay bekleyen "Ödedim" bildirimleri (GD-02/AD-04 iskeleti). */
export default function Cash() {
  const { building } = useBuilding();
  const q = useCashSummary(building?.id);
  const { colors } = useTheme();
  if (q.isPending)
    return (
      <Screen>
        <SkeletonList rows={5} />
      </Screen>
    );
  if (q.error)
    return (
      <Screen>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  const d = q.data;
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderIconButton
              icon={Plus}
              label={tr.expense.title}
              onPress={() => router.push('/gider-ekle')}
            />
          ),
        }}
      />
      <Card style={styles.summary}>
        <AppText variant="footnote" color="textSecondary" weight="600">
          {tr.cash.balance.toLocaleUpperCase('tr-TR')}
        </AppText>
        <MoneyText kurus={d.balance} variant="amount" color={d.balance < 0 ? 'danger' : 'text'} />
        <View style={[styles.split, { borderTopColor: colors.hairline }]}>
          <View style={styles.splitCol}>
            <AppText variant="footnote" color="textSecondary">
              {`${formatPeriod(d.donem)} · ${tr.cash.income}`}
            </AppText>
            <MoneyText
              kurus={d.monthIncome}
              variant="amountSmall"
              color="success"
              decimals={false}
            />
          </View>
          <View style={styles.splitCol}>
            <AppText variant="footnote" color="textSecondary">
              {`${formatPeriod(d.donem)} · ${tr.cash.expense}`}
            </AppText>
            <MoneyText kurus={d.monthExpense} variant="amountSmall" decimals={false} />
          </View>
        </View>
      </Card>

      {d.pending.length ? (
        <ListSection header={tr.cash.pendingTitle}>
          {d.pending.map((p) => (
            <PendingRow key={p.id} p={p} buildingId={building!.id} />
          ))}
        </ListSection>
      ) : null}

      <ListSection header={tr.cash.recentExpenses}>
        {d.recentExpenses.length ? (
          d.recentExpenses.map((e) => (
            <ListRow
              key={e.id}
              icon={Receipt}
              title={e.aciklama || tr.cash.category[e.kategori]}
              subtitle={`${tr.cash.category[e.kategori]} · ${formatDate(e.tarih)}`}
              value={formatMoney(e.tutar)}
              onPress={
                e.fis_url
                  ? async () => {
                      const url = await receiptUrl(e.fis_url!);
                      if (url) WebBrowser.openBrowserAsync(url).catch(() => undefined);
                    }
                  : undefined
              }
            />
          ))
        ) : (
          <ListRow title={tr.cash.noExpenses} />
        )}
      </ListSection>
    </Screen>
  );
}

function PendingRow({
  p,
  buildingId,
  isLast,
}: {
  p: PendingPayment;
  buildingId: string;
  isLast?: boolean;
}) {
  const approve = useApprovePayment(buildingId);
  const reject = useRejectPayment(buildingId);
  const toast = useToast();
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.pending,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <ListRow
        icon={ArrowDownLeft}
        iconColor="warning"
        iconBg="warningSoft"
        title={[`${tr.common.unit} ${p.unit?.ad ?? ''}`, p.odeyen_ad].filter(Boolean).join(' · ')}
        subtitle={`${tr.units.paymentMethod[p.yontem]} · ${formatDate(p.tarih)}${p.not_metni ? ` · ${p.not_metni}` : ''}`}
        value={formatMoney(p.tutar)}
        isLast
      />
      <View style={styles.actions}>
        {p.dekont_url ? (
          <Button
            title={tr.iPaid.viewReceipt}
            variant="tinted"
            size="small"
            style={styles.action}
            onPress={async () => {
              const url = await receiptUrl(p.dekont_url!);
              if (url) WebBrowser.openBrowserAsync(url).catch(() => undefined);
            }}
          />
        ) : null}
        <Button
          title={tr.cash.reject}
          variant="destructive"
          size="small"
          style={styles.action}
          loading={reject.isPending}
          onPress={() =>
            askText(
              tr.cash.reject,
              tr.cash.rejectReason,
              tr.cash.reject,
              tr.cash.rejectDefault,
              (neden) =>
                reject.mutate(
                  { paymentId: p.id, neden },
                  { onError: (e) => toast(errorMessage(e)) },
                ),
            )
          }
        />
        <Button
          title={tr.cash.approve}
          variant="secondary"
          size="small"
          style={styles.action}
          loading={approve.isPending}
          onPress={() =>
            approve.mutate(p.id, {
              onSuccess: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                  () => undefined,
                );
                toast(tr.cash.approved);
              },
              onError: (e) => toast(errorMessage(e)),
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xs, marginBottom: spacing.xxl },
  split: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  splitCol: { flex: 1, gap: 2 },
  pending: { paddingBottom: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg },
  action: { flex: 1 },
});
