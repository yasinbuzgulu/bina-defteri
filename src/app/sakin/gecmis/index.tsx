import { Clock } from 'lucide-react-native';

import {
  EmptyState,
  ErrorState,
  LedgerList,
  pickReceipt,
  Screen,
  SkeletonList,
  useToast,
  type ReceiptSource,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useUpdatePaymentReceipt } from '@/features/cash/api';
import { openReceipt, shareReceipt } from '@/features/cash/receiptFile';
import { useResidentHome } from '@/features/home/api';
import { buildLedger, useUnit } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { showActions } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import type { Tables } from '@/lib/supabase';

/**
 * DB-02: sakinin kendi döneminin borç ve ödeme geçmişi.
 * DK-01: dekontlu ödemeye dokununca görüntüle / indir-paylaş; onay bekliyorsa değiştir.
 */
export default function History() {
  const { userId } = useAuth();
  const { building } = useBuilding();
  const home = useResidentHome(building?.id, userId);
  const unitId = home.data?.occupancy.unit_id;
  const q = useUnit(unitId);
  const update = useUpdatePaymentReceipt(building?.id ?? '');
  const toast = useToast();

  const canReplace = (p: Tables<'payments'>) =>
    p.durum === 'onay_bekliyor' && p.kaydeden === userId;

  const replace = (p: Tables<'payments'>) => {
    const run = async (source: ReceiptSource) => {
      const picked = await pickReceipt(source);
      if (picked === 'tooLarge') return toast(tr.receipt.tooLarge);
      if (!picked) return;
      update.mutate(
        { paymentId: p.id, unitId: p.unit_id, dekont: picked },
        {
          onSuccess: () => toast(tr.receipt.replaced),
          onError: (e) => toast(errorMessage(e)),
        },
      );
    };
    showActions(p.dekont_url ? tr.receipt.replace : tr.receipt.add, [
      { label: tr.expense.receiptCamera, onPress: () => run('camera') },
      { label: tr.expense.receiptLibrary, onPress: () => run('library') },
      { label: tr.receipt.pickFile, onPress: () => run('file') },
    ]);
  };

  const onPayment = (p: Tables<'payments'>) => {
    const path = p.dekont_url;
    const guard = (fn: () => Promise<boolean>) => () =>
      fn()
        .then((ok) => (ok ? undefined : toast(tr.receipt.openFailed)))
        .catch(() => toast(tr.receipt.openFailed));
    showActions(
      tr.iPaid.receipt,
      [
        ...(path
          ? [
              { label: tr.receipt.view, onPress: guard(() => openReceipt(path)) },
              { label: tr.receipt.share, onPress: guard(() => shareReceipt(path, p.tarih)) },
            ]
          : []),
        ...(canReplace(p)
          ? [{ label: path ? tr.receipt.replace : tr.receipt.add, onPress: () => replace(p) }]
          : []),
      ],
      tr.receipt.disclaimerResident,
    );
  };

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
      <LedgerList
        entries={buildLedger(q.data)}
        onPaymentPress={onPayment}
        canPressPayment={(p) => !!p.dekont_url || canReplace(p)}
      />
    </Screen>
  );
}
