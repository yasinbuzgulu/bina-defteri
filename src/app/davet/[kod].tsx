import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  BuildingAvatar,
  Button,
  Card,
  ErrorState,
  KeyboardScreen,
  Skeleton,
  useToast,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { normalizeInviteCode, useAcceptInvite, useInvitePreview } from '@/features/invites/api';
import { pendingInvite } from '@/features/invites/pending';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { radius, spacing } from '@/theme';

/** DV-02: davet bağlantısı (binadefteri://davet/KOD ya da yayındaki davet sayfası, bkz. src/lib/site.ts). */
export default function InviteLanding() {
  const params = useLocalSearchParams<{ kod: string }>();
  const kod = normalizeInviteCode(params.kod ?? '');
  const { session, profileComplete } = useAuth();
  const { setActive } = useBuilding();
  const preview = useInvitePreview(session ? kod : undefined);
  const accept = useAcceptInvite();
  const toast = useToast();

  // Giriş yapılmadıysa kodu sakla; giriş kapısı girişten sonra buraya geri getirir.
  useEffect(() => {
    if (session === null || (session && !profileComplete)) {
      pendingInvite.set(kod).then(() => router.replace(session ? '/profil-tamamla' : '/giris'));
    } else if (session) {
      pendingInvite.clear();
    }
  }, [session, profileComplete, kod]);

  if (!session || !profileComplete) return null;

  const onJoin = () =>
    accept.mutate(kod, {
      onSuccess: (r) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        setActive(r.building_id);
        toast(tr.invite.joined);
        router.dismissAll();
        router.replace('/');
      },
    });

  if (preview.isPending) {
    return (
      <KeyboardScreen>
        <Skeleton height={220} rounded={radius.lg} />
      </KeyboardScreen>
    );
  }
  if (preview.error || !preview.data) {
    return (
      <KeyboardScreen>
        <ErrorState error={preview.error} onRetry={() => preview.refetch()} />
        <Button title={tr.common.back} variant="plain" onPress={() => router.back()} />
      </KeyboardScreen>
    );
  }

  const d = preview.data;
  const blocked = d.durum !== 'gecerli';
  return (
    <KeyboardScreen
      footer={
        blocked ? (
          <Button title={tr.common.close} variant="tinted" onPress={() => router.back()} />
        ) : (
          <Button
            title={tr.invite.join}
            onPress={onJoin}
            loading={accept.isPending}
            testID="join"
          />
        )
      }
    >
      <Card style={styles.card}>
        <BuildingAvatar name={d.apartman} uri={d.logo_url} size={64} />
        <AppText variant="title2" align="center">
          {d.apartman}
        </AppText>
        {d.adres ? (
          <AppText variant="subhead" color="textSecondary" align="center">
            {d.adres}
          </AppText>
        ) : null}
        <View style={styles.divider} />
        <AppText variant="body" align="center">
          {tr.invite.confirmBody(d.apartman, d.daire)}
        </AppText>
        <AppText variant="subhead" color="textSecondary" align="center">
          {tr.invite.invitedAs(`${d.ad ?? ''} ${d.soyad ?? ''}`.trim(), tr.occupancyType[d.tip])}
        </AppText>
      </Card>
      {blocked ? (
        <AppText variant="subhead" color="danger" align="center" style={styles.msg}>
          {tr.invite.status[d.durum]}
        </AppText>
      ) : null}
      {accept.error ? (
        <AppText variant="subhead" color="danger" align="center" style={styles.msg}>
          {errorMessage(accept.error)}
        </AppText>
      ) : null}
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  divider: { height: spacing.md },
  msg: { marginTop: spacing.lg },
});
