import { Image } from 'expo-image';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Ellipsis, Eye, Flag, Megaphone, Pin, SquarePen, Users } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  HeaderIconButton,
  Icon,
  PersonAvatar,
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
  const pinned = list.filter((a) => a.onemli);
  const rest = list.filter((a) => !a.onemli);
  const renderCard = (a: Tables<'announcements'>) => {
    const isUnread = unreadSet.has(a.id);
    const author = a.yazar_ad || tr.role.yonetici;
    const audience = isManager && stats.data ? stats.data.audience(a) : 0;
    const readCount = audience > 0 ? stats.data!.readCount(a.id) : 0;
    const reportCount = isManager ? (reports.data?.get(a.id) ?? 0) : 0;
    const targeted = isManager && a.hedef_unit_ids?.length;
    const hasFooter = audience > 0 || reportCount > 0 || targeted;
    return (
      <Card
        key={a.id}
        style={[styles.card, a.onemli ? { borderWidth: 1, borderColor: colors.danger + '40' } : {}]}
      >
        <View style={styles.meta}>
          <PersonAvatar name={author} size={36} />
          <View style={styles.metaText}>
            <AppText variant="subhead" weight="600" numberOfLines={1}>
              {author}
            </AppText>
            <AppText variant="caption" color="textTertiary">
              {formatDate(a.created_at)}
            </AppText>
          </View>
          {isUnread ? (
            <View
              style={[styles.newPill, { backgroundColor: colors.primary }]}
              accessibilityLabel={tr.announcements.unread}
            >
              <AppText variant="caption" weight="700" color="onPrimary">
                {tr.announcements.newLabel}
              </AppText>
            </View>
          ) : null}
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
        <AppText variant={a.onemli ? 'title3' : 'headline'} style={styles.title}>
          {a.baslik}
        </AppText>
        {a.metin ? (
          <AppText variant="body" color="textSecondary">
            {a.metin}
          </AppText>
        ) : null}
        {a.foto_url ? <AnnouncementPhoto path={a.foto_url} /> : null}
        {hasFooter ? (
          <View style={[styles.footer, { borderTopColor: colors.hairline }]}>
            {audience > 0 ? (
              <View style={styles.readRow}>
                <Icon icon={Eye} size={14} color="textTertiary" />
                <View style={[styles.readTrack, { backgroundColor: colors.surfaceMuted }]}>
                  <View
                    style={[
                      styles.readFill,
                      {
                        backgroundColor: colors.primary,
                        width: `${Math.min(100, (readCount / audience) * 100)}%`,
                      },
                    ]}
                  />
                </View>
                <AppText variant="footnote" color="textSecondary" tabular>
                  {tr.announcements.readBy(readCount, audience)}
                </AppText>
              </View>
            ) : null}
            {reportCount > 0 ? (
              <View style={styles.readRow}>
                <Icon icon={Flag} size={14} color="danger" />
                <AppText variant="footnote" color="danger">
                  {tr.announcements.reportCount(reportCount)}
                </AppText>
              </View>
            ) : null}
            {targeted ? (
              <View style={styles.readRow}>
                <Icon icon={Users} size={14} color="textTertiary" />
                <AppText variant="footnote" color="textTertiary" style={styles.flex}>
                  {tr.announcements.forUnits(
                    a.hedef_unit_ids!.map((id) => unitName.get(id) ?? '?').join(', '),
                  )}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}
      </Card>
    );
  };
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      {header}
      <PushPrompt />
      {pinned.length ? (
        <View style={styles.group}>
          <View style={styles.groupHead}>
            <Icon icon={Pin} size={16} color="danger" />
            <AppText variant="headline" accessibilityRole="header">
              {tr.announcements.pinnedTitle}
            </AppText>
          </View>
          {pinned.map(renderCard)}
        </View>
      ) : null}
      {rest.length ? (
        <View style={styles.group}>
          {pinned.length ? (
            <AppText variant="headline" accessibilityRole="header" style={styles.groupHead}>
              {tr.announcements.allTitle}
            </AppText>
          ) : null}
          {rest.map(renderCard)}
        </View>
      ) : null}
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
  group: { gap: spacing.md, marginBottom: spacing.xxl },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  card: { gap: spacing.xs + 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  metaText: { flex: 1 },
  newPill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  more: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginVertical: -spacing.sm,
  },
  title: { marginTop: spacing.xxs },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, marginTop: spacing.sm },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  readRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  readTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  readFill: { height: 6, borderRadius: 3 },
  flex: { flex: 1 },
});
