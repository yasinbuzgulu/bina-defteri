import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Info } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  DateField,
  Icon,
  KeyboardScreen,
  ModalCancel,
  MultiChipGroup,
  ReceiptPicker,
  SegmentedControl,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useSubmitPayment } from '@/features/cash/api';
import { openPeriods, selectedTotal } from '@/features/cash/periods';
import { useResidentHome } from '@/features/home/api';
import { tr } from '@/i18n/tr';
import { formatPeriod, toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import { radius, spacing, useTheme } from '@/theme';

/**
 * AD-04: sakin ödemeyi bildirir, dekont ekler; yönetici onaylayınca borca sayılır.
 * DK-01: dekont PDF de olabilir. DK-02: ödeme hangi aylar için, seçilebilir.
 */
export default function IPaid() {
  const { colors } = useTheme();
  const { userId } = useAuth();
  const { building } = useBuilding();
  const home = useResidentHome(building?.id, userId);
  const borc = home.data?.balance?.borc ?? 0;
  const [tutar, setTutar] = useState('');
  const [tarih, setTarih] = useState(toISODate());
  const [yontem, setYontem] = useState<'havale' | 'nakit'>('havale');
  // DK-03: başka uygulamadan paylaşılan dekont seçili gelir.
  const shared = useLocalSearchParams<{
    dekontUri?: string;
    dekontType?: string;
    dekontAd?: string;
  }>();
  const [dekont, setDekont] = useState<PickedImage | null>(
    shared.dekontUri
      ? {
          uri: shared.dekontUri,
          mimeType: shared.dekontType || null,
          name: shared.dekontAd || null,
        }
      : null,
  );
  const [not, setNot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [donemler, setDonemler] = useState<string[]>([]);
  const periods = useMemo(() => openPeriods(home.data?.openCharges ?? []), [home.data]);
  const onMonths = (next: string[]) => {
    setDonemler(next);
    setError(null);
    const total = selectedTotal(periods, next);
    setTutar(total > 0 ? formatMoney(total, { symbol: false }) : '');
  };
  const submit = useSubmitPayment(building?.id ?? '');
  const toast = useToast();

  const send = () => {
    const unitId = home.data?.occupancy.unit_id;
    if (!unitId) return;
    const kurus = parseMoney(tutar || (borc ? formatMoney(borc, { symbol: false }) : ''));
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    submit.mutate(
      {
        unitId,
        tutar: kurus,
        tarih,
        yontem,
        dekont,
        not: not.trim() || undefined,
        donemler,
      },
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
        {periods.length > 1 ? (
          <>
            <MultiChipGroup
              label={tr.iPaid.monthsLabel}
              options={periods.map((p) => ({
                value: p.donem,
                label: `${formatPeriod(p.donem, { short: true })} · ${formatMoney(p.kalan)}`,
              }))}
              value={donemler}
              onChange={onMonths}
            />
            <AppText variant="footnote" color="textSecondary" style={styles.monthsHelp}>
              {tr.iPaid.monthsHelp}
            </AppText>
          </>
        ) : null}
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
        <ReceiptPicker
          label={tr.iPaid.receipt}
          value={dekont}
          onChange={setDekont}
          allowDocument
          onTooLarge={() => toast(tr.receipt.tooLarge)}
        />
        <TextField
          label={tr.iPaid.note}
          optional
          value={not}
          onChangeText={setNot}
          maxLength={200}
        />
        <View style={[styles.notice, { backgroundColor: colors.surfaceMuted }]}>
          <Icon icon={Info} size={16} color="textSecondary" />
          <AppText variant="footnote" color="textSecondary" style={styles.noticeText}>
            {tr.receipt.disclaimerResident}
          </AppText>
        </View>
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.xl },
  label: { marginBottom: spacing.sm },
  date: { marginTop: spacing.lg },
  monthsHelp: { marginTop: -spacing.sm, marginBottom: spacing.lg },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  noticeText: { flex: 1 },
});
