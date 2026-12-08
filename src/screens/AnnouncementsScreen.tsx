import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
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
import { useAnnouncementPhoto, useAnnouncements } from '@/features/announcements/api';
import { useUnits } from '@/features/units/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { PushPrompt } from '@/features/push/PushPrompt';
import { tr } from '@/i18n/tr';
import { formatDate } from '@/lib/date';
import { radius, spacing, useTheme } from '@/theme';

/** Duyuru akışı; duyuru yetkisi olanlar sağ üstten yazar (DY-01). */
export function AnnouncementsScreen() {
  const { building, isManager, canPost } = useBuilding();
  const q = useAnnouncements(building?.id);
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
            {a.foto_url ? <AnnouncementPhoto path={a.foto_url} /> : null}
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
