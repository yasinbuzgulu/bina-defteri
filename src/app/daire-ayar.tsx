import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, Button, KeyboardScreen, ModalCancel, TextField, useToast } from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useDeleteUnit, useUnits, useUpdateUnit, type UnitRow } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { confirm } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

/** AP-02: daire adı, kat ve daireye özel aidat. Kaydı olmayan daire silinebilir. */
export default function UnitSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { building } = useBuilding();
  const units = useUnits(building?.id);
  const unit = units.data?.find((u) => u.id === id);
  if (!unit) return <ModalCancel />;
  return <UnitSettingsForm unit={unit} buildingId={building?.id ?? ''} />;
}

function UnitSettingsForm({ unit, buildingId }: { unit: UnitRow; buildingId: string }) {
  const id = unit.id;
  const [ad, setAd] = useState(unit.ad);
  const [kat, setKat] = useState(unit.kat ?? '');
  const [aidat, setAidat] = useState(
    unit.aidat_tutari != null
      ? formatMoney(unit.aidat_tutari, { symbol: false, decimals: false })
      : '',
  );
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateUnit(buildingId);
  const del = useDeleteUnit(buildingId);
  const toast = useToast();

  const save = () => {
    if (!ad.trim()) return setError(tr.units.unitName);
    const kurus = aidat.trim() ? parseMoney(aidat) : null;
    if (aidat.trim() && kurus === null) return setError(tr.errors.gecersiz_tutar);
    update.mutate(
      { id, ad: ad.trim(), kat: kat.trim() || null, aidat_tutari: kurus },
      {
        onSuccess: () => {
          toast(tr.settings.saved);
          router.back();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const remove = () =>
    confirm(tr.units.deleteUnit, `${tr.common.unit} ${unit.ad}`, tr.units.deleteUnit, () =>
      del.mutate(id, {
        onSuccess: () => {
          router.dismissAll();
          router.navigate('/yonetici/daireler');
        },
        onError: (e) => setError(errorMessage(e)),
      }),
    );

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={<Button title={tr.common.save} onPress={save} loading={update.isPending} />}
      >
        <TextField label={tr.units.unitName} value={ad} onChangeText={setAd} maxLength={20} />
        <TextField
          label={tr.units.floor}
          optional
          value={kat}
          onChangeText={setKat}
          maxLength={10}
        />
        <TextField
          label={tr.units.customDues}
          optional
          hint={tr.units.customDuesHint}
          value={aidat}
          onChangeText={setAidat}
          keyboardType="decimal-pad"
          suffix="₺"
        />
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
        <Button
          title={tr.units.deleteUnit}
          variant="plain"
          size="medium"
          onPress={remove}
          loading={del.isPending}
          style={styles.delete}
        />
        <AppText variant="footnote" color="textTertiary" align="center">
          {tr.units.deleteBlocked}
        </AppText>
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  error: { marginBottom: spacing.md },
  delete: { marginTop: spacing.xxl },
});
