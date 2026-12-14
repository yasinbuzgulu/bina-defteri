import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  DateField,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  TextField,
  useToast,
} from '@/components';
import { useBuildingId } from '@/features/building/BuildingProvider';
import { useAddResident } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import type { Enums } from '@/lib/supabase';
import { spacing } from '@/theme';

type Tip = Enums<'occupancy_type'>;

export default function AddOfflineResident() {
  const { unit } = useLocalSearchParams<{ unit: string }>();
  const buildingId = useBuildingId();
  const [ad, setAd] = useState('');
  const [soyad, setSoyad] = useState('');
  const [telefon, setTelefon] = useState('');
  const [tip, setTip] = useState<Tip>('ev_sahibi');
  const [baslangic, setBaslangic] = useState(toISODate());
  const [error, setError] = useState<string | null>(null);
  const add = useAddResident(buildingId);
  const toast = useToast();

  const submit = () => {
    if (!ad.trim()) return setError(tr.errors.ad_gerekli);
    add.mutate(
      {
        unitId: unit,
        ad: ad.trim(),
        soyad: soyad.trim(),
        tip,
        baslangic,
        telefon: telefon.trim() || undefined,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.offline.added);
          router.back();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={<Button title={tr.offline.add} onPress={submit} loading={add.isPending} />}
      >
        <AppText variant="subhead" color="textSecondary" style={styles.lead}>
          {tr.offline.body}
        </AppText>
        <TextField
          label={tr.invite.firstName}
          value={ad}
          onChangeText={(v) => {
            setAd(v);
            setError(null);
          }}
          autoCapitalize="words"
          autoFocus
          error={error ?? undefined}
        />
        <TextField
          label={tr.invite.lastName}
          value={soyad}
          onChangeText={setSoyad}
          autoCapitalize="words"
        />
        <TextField
          label={tr.auth.phone}
          optional
          hint={tr.auth.phoneHint}
          value={telefon}
          onChangeText={setTelefon}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          maxLength={20}
          placeholder="05xx xxx xx xx"
        />
        <AppText variant="subhead" weight="600" style={styles.typeLabel}>
          {tr.invite.typeLabel}
        </AppText>
        <SegmentedControl<Tip>
          value={tip}
          onChange={setTip}
          options={[
            { value: 'ev_sahibi', label: tr.occupancyType.ev_sahibi },
            { value: 'kiraci', label: tr.occupancyType.kiraci },
          ]}
        />
        <DateField
          label={tr.offline.startDate}
          value={baslangic}
          onChange={setBaslangic}
          style={styles.date}
        />
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.xl },
  typeLabel: { marginBottom: spacing.sm },
  date: { marginTop: spacing.xl },
});
