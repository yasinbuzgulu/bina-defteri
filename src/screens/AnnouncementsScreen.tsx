import { Megaphone } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, EmptyState, ErrorState, Screen, SkeletonList } from '@/components';
import { useAnnouncements } from '@/features/announcements/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { formatDate } from '@/lib/date';
import { spacing } from '@/theme';

/** Duyuru akışı (yayınlama Faz 3'te: DY-01). */
export function AnnouncementsScreen() {
  const { building, isManager } = useBuilding();
  const q = useAnnouncements(building?.id);
  if (q.isPending)
    return (
      <Screen>
        <SkeletonList rows={4} />
      </Screen>
    );
  if (q.error)
    return (
      <Screen>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  if (q.data.length === 0)
    return (
      <Screen>
        <EmptyState
          icon={Megaphone}
          title={tr.announcements.empty}
          body={isManager ? tr.announcements.emptyManager : tr.announcements.emptyBody}
        />
      </Screen>
    );
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <View style={styles.list}>
        {q.data.map((a) => (
          <Card key={a.id} style={styles.card}>
            <View style={styles.meta}>
              <AppText variant="footnote" color="textTertiary">
                {`${a.yazar_ad || tr.role.yonetici} · ${formatDate(a.created_at)}`}
              </AppText>
              {a.onemli ? <Badge status="gecikti" label={tr.announcements.important} /> : null}
            </View>
            <AppText variant="headline">{a.baslik}</AppText>
            {a.metin ? (
              <AppText variant="body" color="textSecondary">
                {a.metin}
              </AppText>
            ) : null}
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  card: { gap: spacing.xs + 2 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
