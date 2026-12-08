import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowDownLeft, FileText, Plus, Receipt } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  paymentMonths,
  Button,
  ErrorState,
  HeaderIconButton,
  ListRow,
  ListSection,
  Screen,
  SkeletonList,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import {
  receiptUrl,
  useApprovePayment,
  useCashMonth,
  useCashSummary,
  useRejectPayment,
  type PendingPayment,
} from '@/features/cash/api';
import { CashMonthCard, CategoryBars, MonthSwitcher } from '@/features/cash/CashMonthCard';
import { openReceipt, shareReceipt } from '@/features/cash/receiptFile';
import { tr } from '@/i18n/tr';
import { askText, showActions } from '@/lib/actionSheet';
import { currentPeriod, formatDate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { spacing, useTheme } from '@/theme';

/** Kasa (GD-02): ay seçimi, ay sonu kasa bakiyesi, gider dağılımı, onay bekleyenler, ayın giderleri. */
export default function Cash() {
  const { building } = useBuilding();
  const [donem, setDonem] = useState(currentPeriod);
  const month = useCashMonth(building?.id, donem, true);
  const pending = useCashSummary(building?.id);
  if (month.isPending || pending.isPending)
    return (
      <Screen>
        <SkeletonList rows={5} />
      </Screen>
    );
  if (month.error || pending.error)
    return (
      <Screen>
        <ErrorState
          error={month.error ?? pending.error}
          onRetry={() => {
            month.refetch();
            pending.refetch();
          }}
        />
      </Screen>
    );
  const d = month.data;
  const expenses = d.expenses ?? [];
  return (
    <Screen
      refreshing={month.isRefetching && !month.isPlaceholderData}
      onRefresh={() => {
        month.refetch();
        pending.refetch();
      }}
    >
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
      {pending.data.pending.length ? (
        <ListSection
          header={tr.cash.pendingTitle}
          headerStyle="title"
          footer={tr.receipt.disclaimerManager}
        >
          {pending.data.pending.map((p) => (
            <PendingRow key={p.id} p={p} buildingId={building!.id} />
          ))}
        </ListSection>
      ) : null}

      <MonthSwitcher donem={donem} onChange={setDonem} />
      <CashMonthCard data={d} />
      <Button
        title={tr.report.open}
        icon={FileText}
        variant="tinted"
        size="medium"
        onPress={() => router.push('/rapor')}
        style={styles.report}
      />
      <CategoryBars data={d} />

      <ListSection header={tr.cash.monthExpenses} headerStyle="title">
        {expenses.length ? (
          expenses.map((e) => (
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
  const months = paymentMonths(p);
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
        subtitle={[
          `${tr.units.paymentMethod[p.yontem]} · ${formatDate(p.tarih)}${p.not_metni ? ` · ${p.not_metni}` : ''}`,
          months ? tr.iPaid.monthsFor(months) : null,
        ]
          .filter(Boolean)
          .join('\n')}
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
            onPress={() => {
              const path = p.dekont_url!;
              const guard = (fn: () => Promise<boolean>) => () =>
                fn()
                  .then((ok) => (ok ? undefined : toast(tr.receipt.openFailed)))
                  .catch(() => toast(tr.receipt.openFailed));
              showActions(
                tr.iPaid.receipt,
                [
                  { label: tr.receipt.view, onPress: guard(() => openReceipt(path)) },
                  { label: tr.receipt.share, onPress: guard(() => shareReceipt(path, p.tarih)) },
                ],
                tr.receipt.disclaimerManager,
              );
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
  report: { marginTop: -spacing.md, marginBottom: spacing.xxl },
  pending: { paddingBottom: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg },
  action: { flex: 1 },
});
