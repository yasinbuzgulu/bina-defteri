import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  DateField,
  KeyboardScreen,
  ModalCancel,
  ReceiptPicker,
  SegmentedControl,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useSubmitPayment } from '@/features/cash/api';
import { useResidentHome } from '@/features/home/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

/** AD-04: sakin ödemeyi bildirir, dekont ekler; yönetici onaylayınca borca sayılır. */
export default function IPaid() {
  const { userId } = useAuth();
  const { building } = useBuilding();
  const home = useResidentHome(building?.id, userId);
  const borc = home.data?.balance?.borc ?? 0;
  const [tutar, setTutar] = useState('');
  const [tarih, setTarih] = useState(toISODate());
  const [yontem, setYontem] = useState<'havale' | 'nakit'>('havale');
  const [dekont, setDekont] = useState<PickedImage | null>(null);
  const [not, setNot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmitPayment(building?.id ?? '');
  const toast = useToast();

  const send = () => {
    const unitId = home.data?.occupancy.unit_id;
    if (!unitId) return;
    const kurus = parseMoney(tutar || (borc ? formatMoney(borc, { symbol: false }) : ''));
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    submit.mutate(
      { unitId, tutar: kurus, tarih, yontem, dekont, not: not.trim() || undefined },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.iPaid.sent);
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
        footer={
          <Button
            title={tr.iPaid.send}
            onPress={send}
            loading={submit.isPending}
            disabled={!home.data}
          />
        }
      >
        <AppText variant="subhead" color="textSecondary" style={styles.lead}>
          {tr.iPaid.body}
        </AppText>
        <TextField
          label={tr.iPaid.amount}
          value={tutar}
          onChangeText={(t) => {
            setTutar(t);
            setError(null);
          }}
          placeholder={borc ? formatMoney(borc, { symbol: false }) : '0,00'}
          keyboardType="decimal-pad"
          suffix="₺"
          error={error ?? undefined}
        />
        <AppText variant="subhead" weight="600" style={styles.label}>
          {tr.iPaid.method}
        </AppText>
        <SegmentedControl
          value={yontem}
          onChange={setYontem}
          options={[
            { value: 'havale', label: tr.units.paymentMethod.havale },
            { value: 'nakit', label: tr.units.paymentMethod.nakit },
          ]}
        />
        <DateField
          label={tr.iPaid.date}
          value={tarih}
          onChange={setTarih}
          maximumDate={new Date()}
          style={styles.date}
        />
        <ReceiptPicker label={tr.iPaid.receipt} value={dekont} onChange={setDekont} />
        <TextField
          label={tr.iPaid.note}
          optional
          value={not}
          onChangeText={setNot}
          maxLength={200}
        />
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.xl },
  label: { marginBottom: spacing.sm },
  date: { marginTop: spacing.lg },
});
