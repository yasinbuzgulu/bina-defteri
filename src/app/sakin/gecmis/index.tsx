import { Clock } from 'lucide-react-native';

import { EmptyState, ErrorState, LedgerList, Screen, SkeletonList } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useResidentHome } from '@/features/home/api';
import { buildLedger, useUnit } from '@/features/units/api';
import { tr } from '@/i18n/tr';

/** DB-02: sakinin kendi döneminin borç ve ödeme geçmişi. */
export default function History() {
  const { userId } = useAuth();
  const { building } = useBuilding();
  const home = useResidentHome(building?.id, userId);
  const unitId = home.data?.occupancy.unit_id;
  const q = useUnit(unitId);

  if (home.isPending || (unitId && q.isPending))
    return (
      <Screen>
        <SkeletonList rows={6} />
      </Screen>
    );
  const error = home.error ?? q.error;
  if (error)
    return (
      <Screen>
        <ErrorState error={error} onRetry={() => (home.error ? home.refetch() : q.refetch())} />
      </Screen>
    );
  if (!q.data)
    return (
      <Screen>
        <EmptyState icon={Clock} title={tr.history.empty} />
      </Screen>
    );
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <LedgerList entries={buildLedger(q.data)} />
    </Screen>
  );
}
