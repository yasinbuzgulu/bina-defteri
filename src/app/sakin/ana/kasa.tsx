import { Stack } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, EmptyState, ErrorState, Screen, SkeletonList } from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useCashMonth } from '@/features/cash/api';
import { CashMonthCard, CategoryBars, MonthSwitcher } from '@/features/cash/CashMonthCard';
import { tr } from '@/i18n/tr';
import { currentPeriod } from '@/lib/date';
import { spacing } from '@/theme';

/** GD-02 (sakin): apartman kasasının aylık özeti. Yönetici "sakinler kasayı görsün" açtıysa. */
export default function ResidentCash() {
  const { building } = useBuilding();
  const [donem, setDonem] = useState(currentPeriod);
  const allowed = !!building?.sakin_kasa_gorur;
  const q = useCashMonth(allowed ? building?.id : undefined, donem, false);
  return (
    <Screen
      refreshing={q.isRefetching && !q.isPlaceholderData}
      onRefresh={allowed ? () => q.refetch() : undefined}
    >
      <Stack.Screen options={{ title: tr.cash.seeSummary }} />
      {!allowed ? (
        <EmptyState icon={Wallet} title={tr.cash.seeSummary} body={tr.cash.residentClosed} />
      ) : q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <MonthSwitcher donem={donem} onChange={setDonem} />
          <CashMonthCard data={q.data} />
          <CategoryBars data={q.data} />
          <AppText variant="footnote" color="textTertiary" style={styles.note}>
            {tr.cash.residentNote}
          </AppText>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { marginHorizontal: spacing.lg },
});
