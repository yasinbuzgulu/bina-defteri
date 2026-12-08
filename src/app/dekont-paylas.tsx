import { router } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { FileWarning } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, EmptyState, ModalCancel, Screen } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useResidentHome } from '@/features/home/api';
import { toSharedReceipt } from '@/features/share/sharedFile';
import { tr } from '@/i18n/tr';
import { spacing } from '@/theme';

/**
 * DK-03: banka uygulamasında "Paylaş → Bina Defteri" ile gelen dekontu karşılar.
 * Sakinse dosya seçili hâlde "Ödedim" ekranını açar; ay ve tutarı orada seçer.
 */
export default function SharedReceipt() {
  const { isReady, hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const { session, userId } = useAuth();
  const { building, isLoading } = useBuilding();
  const home = useResidentHome(building?.id, userId);

  const file = shareIntent.files?.[0];
  const parsed = useMemo(() => (file ? toSharedReceipt(file) : null), [file]);
  const unitId = home.data?.occupancy.unit_id;

  useEffect(() => {
    if (!parsed?.ok || !unitId) return;
    const { uri, mimeType, name } = parsed.receipt;
    resetShareIntent();
    router.replace({
      pathname: '/odedim',
      params: { dekontUri: uri, dekontType: mimeType ?? '', dekontAd: name ?? '' },
    });
  }, [parsed, unitId, resetShareIntent]);

  const goHome = () => {
    resetShareIntent();
    router.replace('/');
  };

  const loading =
    !isReady ||
    session === undefined ||
    (!!session && (isLoading || (!!building && home.isPending))) ||
    (parsed?.ok && !!unitId);

  let message: string | null = null;
  if (!loading) {
    if (!hasShareIntent || !file) message = tr.shareIn.noFile;
    else if (!session) message = tr.shareIn.signIn;
    else if (parsed && !parsed.ok)
      message = parsed.reason === 'tooLarge' ? tr.receipt.tooLarge : tr.shareIn.unsupported;
    else if (!unitId) message = tr.shareIn.noUnit;
  }

  return (
    <>
      <ModalCancel onPress={goHome} />
      <Screen scroll={false}>
        {message ? (
          <EmptyState
            icon={FileWarning}
            title={tr.shareIn.title}
            body={message}
            actionTitle={session ? tr.shareIn.home : tr.shareIn.signInAction}
            onAction={goHome}
          />
        ) : (
          <View style={styles.center}>
            <ActivityIndicator />
            <AppText variant="subhead" color="textSecondary">
              {tr.shareIn.preparing}
            </AppText>
          </View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
});
