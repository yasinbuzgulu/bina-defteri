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
  SkeletonList,
  TextField,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useUpdatePayment } from '@/features/cash/api';
import { useUnit } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import type { Tables } from '@/lib/database.types';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

export default function EditPayment() {
  const params = useLocalSearchParams<{ unit: string; payment: string }>();
  const unit = useUnit(params.unit);
  const p = unit.data?.payments.find((x) => x.id === params.payment);
  if (!p) return <SkeletonList />;
  return <EditForm key={p.id} p={p} />;
}

function EditForm({ p }: { p: Tables<'payments'> }) {
  const { building } = useBuilding();
  const [tutar, setTutar] = useState(formatMoney(p.tutar, { symbol: false }));
  const [yontem, setYontem] = useState<'nakit' | 'havale'>(p.yontem);
  const [tarih, setTarih] = useState(p.tarih);
  const [not, setNot] = useState(p.not_metni ?? '');
  const [error, setError] = useState<string | null>(null);
  const update = useUpdatePayment(building?.id ?? '');
  const toast = useToast();

  const submit = () => {
    const kurus = parseMoney(tutar);
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    update.mutate(
      { paymentId: p.id, tutar: kurus, tarih, yontem, not: not.trim() },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.payment.updated);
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
            title={tr.common.save}
            onPress={submit}
            loading={update.isPending}
            testID="save-payment"
          />
        }
      >
        <TextField
          label={tr.payment.amount}
          value={tutar}
          onChangeText={(t) => {
            setTutar(t);
            setError(null);
          }}
          keyboardType="decimal-pad"
          suffix="₺"
          testID="payment-amount"
        />
        <AppText variant="subhead" weight="600" style={styles.label}>
          {tr.payment.method}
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
          label={tr.payment.date}
          value={tarih}
          onChange={setTarih}
          maximumDate={new Date()}
          style={styles.date}
        />
        <TextField
          label={tr.payment.note}
          optional
          value={not}
          onChangeText={setNot}
          maxLength={200}
        />
        <AppText variant="footnote" color="textSecondary">
          {tr.payment.editHint}
        </AppText>
        {error ? (
          <AppText
            variant="footnote"
            color="danger"
            accessibilityLiveRegion="polite"
            style={styles.error}
          >
            {error}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  date: { marginTop: spacing.lg },
  error: { marginTop: spacing.md },
});
