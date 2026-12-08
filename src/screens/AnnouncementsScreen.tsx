import { Image } from 'expo-image';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Ellipsis, Megaphone, SquarePen, Users } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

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
  useToast,
} from '@/components';
import {
  useAnnouncementPhoto,
  useAnnouncements,
  useBlocks,
  useBlockUser,
  useMarkAnnouncementsRead,
  useReadStats,
  useRemoveAnnouncement,
  useReportAnnouncement,
  useReportCounts,
  useUnreadAnnouncements,
} from '@/features/announcements/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useUnits } from '@/features/units/api';
import type { Tables } from '@/lib/supabase';
import { useBuilding } from '@/features/building/BuildingProvider';
import { PushPrompt } from '@/features/push/PushPrompt';
import { tr } from '@/i18n/tr';
import { askText, confirm, showActions } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/date';
import { hitSlop, radius, spacing, useTheme } from '@/theme';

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
  const blocks = useBlocks(userId);
  const reports = useReportCounts(building?.id, isManager);
  const report = useReportAnnouncement(userId);
  const block = useBlockUser(userId);
  const remove = useRemoveAnnouncement();
  const toast = useToast();
  const hidden = new Set((blocks.data ?? []).map((b) => b.blocked));
  const list = (q.data ?? []).filter((a) => !a.yazar || !hidden.has(a.yazar));

  const openActions = (a: Tables<'announcements'>) => {
    const mine = a.yazar === userId;
    const onError = (e: unknown) => toast(errorMessage(e));
    const actions = [];
    if (!mine) {
      actions.push({
        label: tr.announcements.report,
        onPress: () =>
          askText(
            tr.announcements.report,
            tr.announcements.reportMessage,
            tr.announcements.reportSend,
            '',
            (neden) =>
              report.mutate(
                { announcementId: a.id, buildingId: a.building_id, neden },
                { onSuccess: () => toast(tr.announcements.reported), onError },
              ),
          ),
      });
      if (a.yazar)
        actions.push({
          label: tr.announcements.hidePerson(a.yazar_ad || tr.role.yonetici),
          onPress: () =>
            confirm(
              tr.announcements.hidePerson(a.yazar_ad || tr.role.yonetici),
              tr.announcements.hideMessage,
              tr.announcements.hide,
              () =>
                block.mutate(
                  { blocked: a.yazar!, block: true },
                  { onSuccess: () => toast(tr.announcements.hidden), onError },
                ),
            ),
        });
    }
    if (isManager || mine)
      actions.push({
        label: tr.announcements.remove,
        destructive: true,
        onPress: () =>
          confirm(
            tr.announcements.remove,
            tr.announcements.removeMessage,
            tr.announcements.remove,
            () =>
              remove.mutate(a.id, { onSuccess: () => toast(tr.announcements.removed), onError }),
          ),
      });
    showActions(a.baslik, actions);
  };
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
  if (list.length === 0)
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
        {list.map((a) => (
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr.announcements.more}
                hitSlop={hitSlop}
                onPress={() => openActions(a)}
                style={styles.more}
              >
                <Icon icon={Ellipsis} size={20} color="textTertiary" />
              </Pressable>
            </View>
            <AppText variant="headline">{a.baslik}</AppText>
            {a.metin ? (
              <AppText variant="body" color="textSecondary">
                {a.metin}
              </AppText>
            ) : null}
            {a.foto_url ? <AnnouncementPhoto path={a.foto_url} /> : null}
            {isManager && reports.data?.get(a.id) ? (
              <AppText variant="footnote" color="danger" style={styles.reads}>
                {tr.announcements.reportCount(reports.data.get(a.id)!)}
              </AppText>
            ) : null}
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
  more: { minWidth: 32, minHeight: 32, alignItems: 'flex-end', justifyContent: 'center' },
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
