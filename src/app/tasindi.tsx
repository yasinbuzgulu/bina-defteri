import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, Button, DateField, KeyboardScreen, ModalCancel, useToast } from '@/components';
import { useBuildingId } from '@/features/building/BuildingProvider';
import { useMoveOut } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { spacing } from '@/theme';

/** DV-03: sakini taşındı olarak işaretle; geçmiş kayıtlar korunur. */
export default function MoveOut() {
  const { occupancy, name = '' } = useLocalSearchParams<{ occupancy: string; name?: string }>();
  const buildingId = useBuildingId();
  const [bitis, setBitis] = useState(toISODate());
  const [error, setError] = useState<string | null>(null);
  const moveOut = useMoveOut(buildingId);
  const toast = useToast();

  const submit = () =>
    moveOut.mutate(
      { occupancyId: occupancy, bitis },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.moveOut.done);
          router.back();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        footer={
          <Button
            title={tr.moveOut.confirm}
            variant="destructive"
            onPress={submit}
            loading={moveOut.isPending}
          />
        }
      >
        <AppText variant="body" color="textSecondary" style={styles.lead}>
          {tr.moveOut.body(name)}
        </AppText>
        <DateField
          label={tr.moveOut.date}
          value={bitis}
          onChange={setBitis}
          maximumDate={new Date()}
        />
        {error ? (
          <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({ lead: { marginBottom: spacing.xl } });
