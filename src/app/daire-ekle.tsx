import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  TextField,
  useToast,
} from '@/components';
import { useBuildingId } from '@/features/building/BuildingProvider';
import { useAddUnit, useAddUnitsBulk } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

type Mode = 'toplu' | 'tek';

/** AP-02: daireleri toplu ("1'den 12'ye") ya da tek tek ekle. */
export default function AddUnits() {
  const buildingId = useBuildingId();
  const [mode, setMode] = useState<Mode>('toplu');
  return (
    <>
      <ModalCancel />
      {mode === 'toplu' ? (
        <BulkForm buildingId={buildingId} mode={mode} setMode={setMode} />
      ) : (
        <SingleForm buildingId={buildingId} mode={mode} setMode={setMode} />
      )}
    </>
  );
}

function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <View style={styles.mode}>
      <SegmentedControl<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'toplu', label: tr.units.bulkTab },
          { value: 'tek', label: tr.units.singleTab },
        ]}
      />
    </View>
  );
}

function done(toast: (m: string) => void, n: number) {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  toast(tr.units.added(n));
  router.back();
}

function BulkForm({
  buildingId,
  mode,
  setMode,
}: {
  buildingId: string;
  mode: Mode;
  setMode: (m: Mode) => void;
}) {
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState('');
  const [prefix, setPrefix] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = useAddUnitsBulk(buildingId);
  const toast = useToast();
  const f = Number(from);
  const t = Number(to);
  const valid =
    Number.isInteger(f) && Number.isInteger(t) && f >= 0 && t >= f && t - f < 500 && to !== '';
  const count = valid ? t - f + 1 : 0;

  const submit = () => {
    if (!valid) return setError(tr.errors.gecersiz_aralik);
    add.mutate(
      { from: f, to: t, prefix: prefix.trim() },
      { onSuccess: (n) => done(toast, n ?? 0), onError: (e) => setError(errorMessage(e)) },
    );
  };

  return (
    <KeyboardScreen
      headerOffset={60}
      footer={
        <Button
          title={count ? tr.units.bulkAdd(count) : tr.units.addTitle}
          onPress={submit}
          disabled={!valid}
          loading={add.isPending}
          testID="bulk-add"
        />
      }
    >
      <ModeSwitch mode={mode} setMode={setMode} />
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField
            label={tr.units.from}
            value={from}
            onChangeText={(v) => {
              setFrom(v.replace(/\D/g, ''));
              setError(null);
            }}
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label={tr.units.to}
            value={to}
            placeholder="12"
            onChangeText={(v) => {
              setTo(v.replace(/\D/g, ''));
              setError(null);
            }}
            keyboardType="number-pad"
            maxLength={4}
            autoFocus
            testID="bulk-to"
          />
        </View>
      </View>
      <TextField
        label={tr.units.prefix}
        optional
        hint={tr.units.prefixHint}
        value={prefix}
        onChangeText={setPrefix}
        autoCapitalize="characters"
        maxLength={8}
      />
      {valid ? (
        <Card style={styles.preview}>
          <AppText variant="subhead" color="textSecondary">
            {tr.units.bulkPreview(count, `${prefix.trim()}${f}`, `${prefix.trim()}${t}`)}
          </AppText>
        </Card>
      ) : null}
      {error ? (
        <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </KeyboardScreen>
  );
}

function SingleForm({
  buildingId,
  mode,
  setMode,
}: {
  buildingId: string;
  mode: Mode;
  setMode: (m: Mode) => void;
}) {
  const [ad, setAd] = useState('');
  const [kat, setKat] = useState('');
  const [aidat, setAidat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = useAddUnit(buildingId);
  const toast = useToast();

  const submit = () => {
    if (!ad.trim()) return setError(tr.units.unitName);
    const kurus = aidat.trim() ? parseMoney(aidat) : null;
    if (aidat.trim() && kurus === null) return setError(tr.errors.gecersiz_tutar);
    add.mutate(
      { ad: ad.trim(), kat: kat.trim(), aidat: kurus },
      { onSuccess: () => done(toast, 1), onError: (e) => setError(errorMessage(e)) },
    );
  };

  return (
    <KeyboardScreen
      headerOffset={60}
      footer={
        <Button
          title={tr.units.addOne}
          onPress={submit}
          disabled={!ad.trim()}
          loading={add.isPending}
        />
      }
    >
      <ModeSwitch mode={mode} setMode={setMode} />
      <TextField
        label={tr.units.unitName}
        placeholder={tr.units.unitNamePlaceholder}
        value={ad}
        onChangeText={(v) => {
          setAd(v);
          setError(null);
        }}
        autoFocus
        maxLength={20}
      />
      <TextField label={tr.units.floor} optional value={kat} onChangeText={setKat} maxLength={10} />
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
        <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  mode: { marginBottom: spacing.xl },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  preview: { marginBottom: spacing.lg },
});
