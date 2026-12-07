import { Redirect, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { pendingInvite } from '@/features/invites/pending';
import { useTheme } from '@/theme';

/** Giriş kapısı: oturum → profil → bekleyen davet → apartman → role göre sekmeler. */
export default function Gate() {
  const { session, profile, profileComplete } = useAuth();
  const { memberships, isLoading, error, isManager, refetch } = useBuilding();
  const { colors } = useTheme();
  const [pending, setPending] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    pendingInvite.get().then(setPending);
  }, [session]);

  let target: Href | null = null;
  if (session === null) target = '/giris';
  else if (session && profile !== undefined && !profileComplete) target = '/profil-tamamla';
  else if (session && profileComplete && pending)
    target = { pathname: '/davet/[kod]', params: { kod: pending } };
  else if (session && profileComplete && pending === null && !isLoading && memberships) {
    target = memberships.length === 0 ? '/baslangic' : isManager ? '/yonetici/ana' : '/sakin/ana';
  }

  if (target) return <Redirect href={target} />;

  if (error && !memberships) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState error={error} onRetry={() => refetch()} />
      </View>
    );
  }

  return (
    <View style={[styles.center, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.textTertiary} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
