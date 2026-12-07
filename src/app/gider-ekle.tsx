import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  ChipGroup,
  DateField,
  KeyboardScreen,
  ModalCancel,
  ReceiptPicker,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuildingId } from '@/features/building/BuildingProvider';
import { useAddExpense, type NewExpense } from '@/features/cash/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

type Kategori = NewExpense['kategori'];
const KATEGORILER: Kategori[] = [
  'temizlik',
  'elektrik',
  'su',
  'asansor',
  'bahce',
  'tamirat',
  'diger',
];

/** GD-01: gider kaydı. Fiş fotoğrafı özel depoya yüklenir. */
export default function AddExpense() {
  const buildingId = useBuildingId();
  const { userId } = useAuth();
  const [tutar, setTutar] = useState('');
  const [kategori, setKategori] = useState<Kategori | null>(null);
  const [tarih, setTarih] = useState(toISODate());
  const [aciklama, setAciklama] = useState('');
  const [fis, setFis] = useState<PickedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const add = useAddExpense(buildingId, userId);
  const toast = useToast();

  const submit = () => {
    const kurus = parseMoney(tutar);
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    if (!kategori) return setError(tr.expense.category);
    add.mutate(
      { tutar: kurus, kategori, tarih, aciklama: aciklama.trim(), fis },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.expense.saved);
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
        footer={<Button title={tr.expense.save} onPress={submit} loading={add.isPending} />}
      >
        <TextField
          label={tr.expense.amount}
          value={tutar}
          onChangeText={(t) => {
            setTutar(t);
            setError(null);
          }}
          placeholder="0,00"
          keyboardType="decimal-pad"
          suffix="₺"
          autoFocus
        />
        <ChipGroup
          label={tr.expense.category}
          value={kategori}
          onChange={(k) => {
            setKategori(k);
            setError(null);
          }}
          options={KATEGORILER.map((k) => ({ value: k, label: tr.cash.category[k] }))}
        />
        <DateField
          label={tr.expense.date}
          value={tarih}
          onChange={setTarih}
          maximumDate={new Date()}
        />
        <TextField
          label={tr.expense.description}
          optional
          placeholder={tr.expense.descriptionPlaceholder}
          value={aciklama}
          onChangeText={setAciklama}
          maxLength={200}
        />
        <ReceiptPicker label={tr.expense.receipt} value={fis} onChange={setFis} />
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

const styles = StyleSheet.create({ error: { marginTop: spacing.sm } });
