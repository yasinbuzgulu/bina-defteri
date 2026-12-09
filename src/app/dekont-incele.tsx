import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { FileText, Share2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  KeyboardScreen,
  ModalCancel,
  Skeleton,
  useToast,
} from '@/components';
import { paymentMonths } from '@/components/LedgerList';
import { useBuilding } from '@/features/building/BuildingProvider';
import { receiptUrl, useApprovePayment, useRejectPayment } from '@/features/cash/api';
import { openReceipt, receiptMime, shareReceipt } from '@/features/cash/receiptFile';
import { tr } from '@/i18n/tr';
import { askText } from '@/lib/actionSheet';
import { formatDate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { supabase, type Tables } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme';

type Row = Tables<'payments'> & { unit: { ad: string } | null };

/** TF-06: yönetici sakinin bildirdiği ödemeyi dekontuyla birlikte tek ekranda inceler, onaylar ya da reddeder. */
export default function ReceiptReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { building, isManager } = useBuilding();
  const { colors } = useTheme();
  const toast = useToast();
  const approve = useApprovePayment(building?.id ?? '');
  const reject = useRejectPayment(building?.id ?? '');

  const q = useQuery({
    queryKey: ['payment-review', id],
    enabled: !!id && isManager,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*, unit:units(ad)')
        .eq('id', id!)
        .single();
      if (error) throw error;
      const p = data as Row;
      const url = p.dekont_url ? await receiptUrl(p.dekont_url) : null;
      return { p, url };
    },
  });

  if (!isManager) {
    return (
      <>
        <ModalCancel />
        <EmptyState icon={FileText} title={tr.report.managerOnly} />
      </>
    );
  }
  if (q.error) {
    return (
      <>
        <ModalCancel />
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </>
    );
  }
  if (!q.data) {
    return (
      <>
        <ModalCancel />
        <View style={styles.pad}>
          <Skeleton height={360} rounded={radius.lg} />
        </View>
      </>
    );
  }

  const { p, url } = q.data;
  const pending = p.durum === 'onay_bekliyor';
  const isPdf = !!p.dekont_url && receiptMime(p.dekont_url).ext === 'pdf';
  const months = paymentMonths(p);
  const done = (msg: string) => {
    toast(msg);
    router.back();
  };

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          pending ? (
            <View style={styles.footer}>
              <Button
                title={tr.cash.reject}
                variant="destructive"
                style={styles.flex}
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
                        {
                          onSuccess: () => done(tr.review.rejected),
                          onError: (e) => toast(errorMessage(e)),
                        },
                      ),
                  )
                }
              />
              <Button
                title={tr.cash.approve}
                style={styles.flex}
                loading={approve.isPending}
                onPress={() =>
                  approve.mutate(p.id, {
                    onSuccess: () => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                        () => undefined,
                      );
                      done(tr.cash.approved);
                    },
                    onError: (e) => toast(errorMessage(e)),
                  })
                }
              />
            </View>
          ) : undefined
        }
      >
        <View style={styles.summary}>
          <AppText variant="amount" tabular>
            {formatMoney(p.tutar)}
          </AppText>
          <AppText variant="subhead" color="textSecondary">
            {[`${tr.common.unit} ${p.unit?.ad ?? ''}`, p.odeyen_ad].filter(Boolean).join(' · ')}
          </AppText>
          <AppText variant="footnote" color="textSecondary">
            {`${tr.units.paymentMethod[p.yontem]} · ${formatDate(p.tarih)}`}
          </AppText>
          {months ? (
            <AppText variant="footnote" color="textSecondary">
              {tr.iPaid.monthsFor(months)}
            </AppText>
          ) : null}
          {p.not_metni ? (
            <AppText variant="footnote" color="textSecondary">
              {`${tr.iPaid.note}: ${p.not_metni}`}
            </AppText>
          ) : null}
        </View>

        {!p.dekont_url ? (
          <Card>
            <AppText variant="subhead" color="textSecondary" align="center">
              {tr.review.noReceipt}
            </AppText>
          </Card>
        ) : isPdf || !url ? (
          <Card style={styles.pdf}>
            <Icon icon={FileText} size={36} color="primary" />
            <Button
              title={tr.review.openPdf}
              variant="tinted"
              onPress={() => openReceipt(p.dekont_url!).catch(() => toast(tr.receipt.openFailed))}
            />
          </Card>
        ) : (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={tr.review.receiptImage}
            accessibilityHint={tr.review.zoomHint}
            onPress={() => openReceipt(p.dekont_url!).catch(() => toast(tr.receipt.openFailed))}
            style={[styles.imageWrap, { backgroundColor: colors.surfaceMuted }]}
          >
            <Image source={{ uri: url }} style={styles.image} contentFit="contain" />
          </Pressable>
        )}

        {p.dekont_url ? (
          <View style={styles.links}>
            <Button
              title={tr.receipt.share}
              icon={Share2}
              variant="plain"
              size="small"
              onPress={() =>
                shareReceipt(p.dekont_url!, p.tarih).catch(() => toast(tr.receipt.openFailed))
              }
            />
          </View>
        ) : null}

        <AppText variant="footnote" color="textTertiary" style={styles.note}>
          {tr.receipt.disclaimerManager}
        </AppText>
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  summary: { alignItems: 'center', gap: 2, marginBottom: spacing.lg },
  imageWrap: { borderRadius: radius.lg, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 0.7 },
  pdf: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  links: { alignItems: 'center', marginTop: spacing.sm },
  note: { marginTop: spacing.md },
  footer: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
