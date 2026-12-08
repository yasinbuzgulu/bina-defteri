import { Image } from 'expo-image';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Megaphone, SquarePen, Users } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  HeaderIconButton,
  Icon,
  Screen,
  SkeletonList,
} from '@/components';
import {
  useAnnouncementPhoto,
  useAnnouncements,
  useMarkAnnouncementsRead,
  useReadStats,
  useUnreadAnnouncements,
} from '@/features/announcements/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useUnits } from '@/features/units/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { PushPrompt } from '@/features/push/PushPrompt';
import { tr } from '@/i18n/tr';
import { formatDate } from '@/lib/date';
import { radius, spacing, useTheme } from '@/theme';

/** Duyuru akışı; duyuru yetkisi olanlar sağ üstten yazar (DY-01). */
export function AnnouncementsScreen() {
  const { building, isManager, canPost } = useBuilding();
  const { userId } = useAuth();
  const q = useAnnouncements(building?.id);
  const unread = useUnreadAnnouncements(building?.id, userId);
  const markRead = useMarkAnnouncementsRead(building?.id, userId);
  const stats = useReadStats(building?.id, isManager);
  const unreadIds = unread.data;
  const { mutate: mark } = markRead;
  // Ekran görüldüğünde okunmamışları okundu say; rozet sekmeden ayrılınca değil, burada iner.
  // Bu ziyarette yeni olanlar, okundu işaretlendikten sonra da noktayla gösterilir.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  useFocusEffect(
    useCallback(() => {
      if (!unreadIds?.length) return;
      setFresh((prev) => new Set([...prev, ...unreadIds]));
      mark(unreadIds);
    }, [unreadIds, mark]),
  );
  const { colors } = useTheme();
  const unreadSet = new Set([...fresh, ...(unreadIds ?? [])]);
  const units = useUnits(isManager ? building?.id : undefined);
  const unitName = new Map((units.data ?? []).map((u) => [u.id, u.ad]));
  const compose = () => router.push('/duyuru-yaz');
  const header = (
    <Stack.Screen
      options={{
        headerRight: canPost
          ? () => (
              <HeaderIconButton
                icon={SquarePen}
                label={tr.announcements.compose}
                onPress={compose}
              />
            )
          : undefined,
      }}
    />
  );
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
        {header}
        <EmptyState
          icon={Megaphone}
          title={tr.announcements.empty}
          body={canPost ? tr.announcements.emptyManager : tr.announcements.emptyBody}
          actionTitle={canPost ? tr.announcements.compose : undefined}
          onAction={canPost ? compose : undefined}
        />
      </Screen>
    );
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      {header}
      <PushPrompt />
      <View style={styles.list}>
        {q.data.map((a) => (
          <Card key={a.id} style={styles.card}>
            <View style={styles.meta}>
              <View style={styles.metaLeft}>
                {unreadSet.has(a.id) ? (
                  <View
                    style={[styles.dot, { backgroundColor: colors.primary }]}
                    accessibilityLabel={tr.announcements.unread}
                  />
                ) : null}
                <AppText variant="footnote" color="textTertiary" style={styles.metaText}>
                  {`${a.yazar_ad || tr.role.yonetici} · ${formatDate(a.created_at)}`}
                </AppText>
              </View>
              {a.onemli ? <Badge status="gecikti" label={tr.announcements.important} /> : null}
            </View>
            <AppText variant="headline">{a.baslik}</AppText>
            {a.metin ? (
              <AppText variant="body" color="textSecondary">
                {a.metin}
              </AppText>
            ) : null}
            {a.foto_url ? <AnnouncementPhoto path={a.foto_url} /> : null}
            {isManager && stats.data && stats.data.audience(a) > 0 ? (
              <AppText variant="footnote" color="textTertiary" style={styles.reads}>
                {tr.announcements.readBy(stats.data.readCount(a.id), stats.data.audience(a))}
              </AppText>
            ) : null}
            {isManager && a.hedef_unit_ids?.length ? (
              <View style={styles.target}>
                <Icon icon={Users} size={14} color="textTertiary" />
                <AppText variant="footnote" color="textTertiary">
                  {tr.announcements.forUnits(
                    a.hedef_unit_ids.map((id) => unitName.get(id) ?? '?').join(', '),
                  )}
                </AppText>
              </View>
            ) : null}
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function AnnouncementPhoto({ path }: { path: string }) {
  const url = useAnnouncementPhoto(path);
  const { colors } = useTheme();
  return (
    <Image
      source={url.data ? { uri: url.data } : undefined}
      style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
      contentFit="cover"
      transition={150}
      accessibilityIgnoresInvertColors
    />
  );
}

const styles = StyleSheet.create({
  metaLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2, flex: 1 },
  metaText: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  reads: { marginTop: spacing.xs },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, marginTop: spacing.sm },
  target: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  list: { gap: spacing.md },
  card: { gap: spacing.xs + 2 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
