import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  ChipGroup,
  DateField,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  TextField,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useRecordPayment } from '@/features/cash/api';
import { activeOccupants, useUnits } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

const OTHER = '__baska__';

/** AD-03: ödeme kaydı (tutar, yöntem, tarih, ödeyen). Dağıtım sunucuda tek transaction'da yapılır. */
export default function RecordPayment() {
  const params = useLocalSearchParams<{ unit?: string }>();
  const { building } = useBuilding();
  const units = useUnits(building?.id);
  const [unitId, setUnitId] = useState<string | null>(params.unit ?? null);
  const unit = units.data?.find((u) => u.id === unitId);
  const borc = unit?.balance?.borc ?? 0;
  const [tutar, setTutar] = useState('');
  const [yontem, setYontem] = useState<'nakit' | 'havale'>('havale');
  const [tarih, setTarih] = useState(toISODate());
  const [payer, setPayer] = useState<string | null>(null);
  const [payerName, setPayerName] = useState('');
  const [not, setNot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const record = useRecordPayment(building?.id ?? '');
  const toast = useToast();

  const occupants = useMemo(() => (unit ? activeOccupants(unit) : []), [unit]);
  const effectivePayer = payer ?? occupants[0]?.id ?? OTHER;

  const pickUnit = (id: string) => {
    setUnitId(id);
    setPayer(null);
    setError(null);
  };

  const submit = () => {
    if (!unitId) return setError(tr.payment.chooseUnit);
    const kurus = parseMoney(tutar || (borc ? formatMoney(borc, { symbol: false }) : ''));
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    const occ = occupants.find((o) => o.id === effectivePayer);
    record.mutate(
      {
        unitId,
        tutar: kurus,
        yontem,
        tarih,
        odeyenOccupancy: occ?.id,
        odeyenAd: occ ? `${occ.ad} ${occ.soyad}`.trim() : payerName.trim() || undefined,
        not: not.trim() || undefined,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.payment.saved);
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
            title={tr.payment.save}
            onPress={submit}
            loading={record.isPending}
            testID="save-payment"
          />
        }
      >
        {!params.unit ? (
          units.data?.length ? (
            <ChipGroup
              label={tr.payment.unit}
              value={unitId}
              onChange={pickUnit}
              options={units.data.map((u) => ({ value: u.id, label: u.ad }))}
            />
          ) : (
            <AppText variant="subhead" color="textSecondary" style={styles.block}>
              {tr.payment.noUnits}
            </AppText>
          )
        ) : null}
        <TextField
          label={tr.payment.amount}
          value={tutar}
          placeholder={borc ? formatMoney(borc, { symbol: false }) : '0,00'}
          onChangeText={(t) => {
            setTutar(t);
            setError(null);
          }}
          keyboardType="decimal-pad"
          suffix="₺"
          hint={unit ? tr.payment.amountHint(formatMoney(borc)) : undefined}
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
        {unit ? (
          <ChipGroup
            label={tr.payment.payer}
            value={effectivePayer}
            onChange={setPayer}
            options={[
              ...occupants.map((o) => ({ value: o.id, label: `${o.ad} ${o.soyad}`.trim() })),
              { value: OTHER, label: tr.payment.otherPayer },
            ]}
          />
        ) : null}
        {unit && effectivePayer === OTHER ? (
          <TextField
            label={tr.payment.otherPayerName}
            optional
            value={payerName}
            onChangeText={setPayerName}
            autoCapitalize="words"
          />
        ) : null}
        <TextField
          label={tr.payment.note}
          optional
          value={not}
          onChangeText={setNot}
          maxLength={200}
        />
        <AppText variant="footnote" color="textSecondary">
          {tr.payment.allocationHint}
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
  block: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.sm },
  date: { marginTop: spacing.lg },
  error: { marginTop: spacing.md },
});
