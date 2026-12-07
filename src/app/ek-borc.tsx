import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  DateField,
  KeyboardScreen,
  ModalCancel,
  MultiChipGroup,
  SegmentedControl,
  TextField,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useCreateExtraCharge } from '@/features/cash/api';
import { useUnits } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { toISODate } from '@/lib/date';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney, splitEvenly } from '@/lib/money';
import { spacing } from '@/theme';

type Mode = 'daire' | 'bol';
type Target = 'tumu' | 'secili';

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** AD-02: ek borç (tüm dairelere ya da seçili dairelere; daire başı ya da toplamı eşit böl). */
export default function ExtraCharge() {
  const { building } = useBuilding();
  const units = useUnits(building?.id);
  const [aciklama, setAciklama] = useState('');
  const [tutar, setTutar] = useState('');
  const [mode, setMode] = useState<Mode>('daire');
  const [target, setTarget] = useState<Target>('tumu');
  const [selected, setSelected] = useState<string[]>([]);
  const [sonOdeme, setSonOdeme] = useState(inDays(14));
  const [error, setError] = useState<string | null>(null);
  const create = useCreateExtraCharge(building?.id ?? '');
  const toast = useToast();

  const all = units.data ?? [];
  const n = target === 'tumu' ? all.length : selected.length;
  const kurus = parseMoney(tutar);
  let preview: string | null = null;
  if (kurus && kurus > 0 && n > 0) {
    preview =
      mode === 'daire'
        ? tr.extra.previewPerUnit(n, formatMoney(kurus), formatMoney(kurus * n))
        : tr.extra.previewSplit(n, formatMoney(splitEvenly(kurus, n)[n - 1]));
  }

  const submit = () => {
    if (!aciklama.trim()) return setError(tr.errors.aciklama_gerekli);
    if (!kurus || kurus <= 0) return setError(tr.errors.gecersiz_tutar);
    if (n === 0) return setError(tr.errors.daire_secilmedi);
    create.mutate(
      {
        aciklama: aciklama.trim(),
        tutar: kurus,
        sonOdeme,
        unitIds: target === 'tumu' ? null : selected,
        esitBol: mode === 'bol',
      },
      {
        onSuccess: (count) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.extra.saved(count ?? n));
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
        footer={<Button title={tr.extra.save} onPress={submit} loading={create.isPending} />}
      >
        <TextField
          label={tr.extra.description}
          placeholder={tr.extra.descriptionPlaceholder}
          value={aciklama}
          onChangeText={(t) => {
            setAciklama(t);
            setError(null);
          }}
          maxLength={120}
          autoFocus
        />
        <TextField
          label={tr.extra.amount}
          value={tutar}
          onChangeText={(t) => {
            setTutar(t);
            setError(null);
          }}
          placeholder="0,00"
          keyboardType="decimal-pad"
          suffix="₺"
        />
        <AppText variant="subhead" weight="600" style={styles.label}>
          {tr.extra.mode}
        </AppText>
        <SegmentedControl<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'daire', label: tr.extra.perUnit },
            { value: 'bol', label: tr.extra.split },
          ]}
        />
        <AppText variant="subhead" weight="600" style={[styles.label, styles.gap]}>
          {tr.extra.target}
        </AppText>
        <SegmentedControl<Target>
          value={target}
          onChange={setTarget}
          options={[
            { value: 'tumu', label: `${tr.extra.allUnits} · ${all.length}` },
            { value: 'secili', label: tr.extra.selectedUnits },
          ]}
        />
        {target === 'secili' ? (
          <View style={styles.gap}>
            <MultiChipGroup
              value={selected}
              onChange={setSelected}
              options={all.map((u) => ({ value: u.id, label: u.ad }))}
            />
          </View>
        ) : null}
        <DateField
          label={tr.extra.dueDate}
          value={sonOdeme}
          onChange={setSonOdeme}
          style={styles.gap}
        />
        {preview ? (
          <Card style={styles.preview}>
            <AppText variant="subhead" color="textSecondary">
              {preview}
            </AppText>
          </Card>
        ) : null}
        {error ? (
          <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  gap: { marginTop: spacing.lg },
  preview: { marginBottom: spacing.md },
});
