import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronRight, FileText } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components';
import { tr } from '@/i18n/tr';
import { radius, spacing, useTheme } from '@/theme';

import { receiptUrl } from './api';
import { receiptMime } from './receiptFile';

export function ReceiptThumb({ paymentId, path }: { paymentId: string; path: string | null }) {
  const { colors } = useTheme();
  const isPdf = !!path && receiptMime(path).ext === 'pdf';
  const url = useQuery({
    queryKey: ['receipt-url', path],
    enabled: !!path && !isPdf,
    staleTime: 5 * 60_000,
    queryFn: () => receiptUrl(path!),
  });

  if (!path) {
    return (
      <AppText variant="footnote" color="textSecondary" style={styles.none}>
        {tr.review.noReceipt}
      </AppText>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr.review.thumb}
      onPress={() => router.push({ pathname: '/dekont-incele', params: { id: paymentId } })}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]}>
        {url.data ? (
          <Image source={{ uri: url.data }} style={styles.thumb} contentFit="cover" />
        ) : (
          <>
            <Icon icon={FileText} size={20} color="textSecondary" />
            {isPdf ? (
              <AppText variant="caption" weight="600" color="textSecondary">
                PDF
              </AppText>
            ) : null}
          </>
        )}
      </View>
      <AppText variant="subhead" weight="600" color="primary" style={styles.label}>
        {tr.review.open}
      </AppText>
      <Icon icon={ChevronRight} size={18} color="textTertiary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    minHeight: 44,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: { flex: 1 },
  none: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
});
