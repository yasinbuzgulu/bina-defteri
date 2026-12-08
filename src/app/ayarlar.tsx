import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  KeyboardScreen,
  ListSection,
  LogoPicker,
  ModalCancel,
  Stepper,
  SwitchRow,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import {
  formatIban,
  isValidTrIban,
  normalizeIban,
  uploadLogo,
  useUpdateBuilding,
} from '@/features/building/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { formatMoney, parseMoney } from '@/lib/money';
import type { Tables } from '@/lib/supabase';
import { spacing } from '@/theme';

/** AP-03: apartman bilgileri, aidat ve şeffaflık ayarları. */
export default function BuildingSettings() {
  const { building } = useBuilding();
  if (!building) return <ModalCancel />;
  return <SettingsForm b={building} />;
}

function SettingsForm({ b }: { b: Tables<'buildings'> }) {
  const [ad, setAd] = useState(b.ad);
  const [adres, setAdres] = useState(b.adres ?? '');
  const [iban, setIban] = useState(b.iban ? formatIban(b.iban) : '');
  const [ibanAlici, setIbanAlici] = useState(b.iban_alici ?? '');
  const [aidat, setAidat] = useState(
    b.varsayilan_aidat ? formatMoney(b.varsayilan_aidat, { symbol: false, decimals: false }) : '',
  );
  const [gun, setGun] = useState(b.son_odeme_gunu);
  const [kasa, setKasa] = useState(b.sakin_kasa_gorur);
  const [hatirlatma, setHatirlatma] = useState(b.hatirlatma_acik);
  const [aylikRapor, setAylikRapor] = useState(b.aylik_rapor_acik);
  const [otomatik, setOtomatik] = useState(b.otomatik_aidat);
  const [logo, setLogo] = useState<PickedImage | string | null>(b.logo_url);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const update = useUpdateBuilding(b.id);
  const toast = useToast();

  const save = async () => {
    if (!ad.trim()) return setErrors({ ad: tr.building.nameRequired });
    if (iban.trim() && !isValidTrIban(iban)) return setErrors({ iban: tr.building.ibanInvalid });
    const kurus = aidat.trim() ? parseMoney(aidat) : 0;
    if (kurus === null) return setErrors({ aidat: tr.errors.gecersiz_tutar });
    setErrors({});
    setSaving(true);
    try {
      let logo_url = b.logo_url;
      if (logo && typeof logo !== 'string')
        logo_url = await uploadLogo(b.id, logo.uri, logo.mimeType);
      await update.mutateAsync({
        ad: ad.trim(),
        adres: adres.trim() || null,
        iban: iban.trim() ? normalizeIban(iban) : null,
        iban_alici: ibanAlici.trim() || null,
        varsayilan_aidat: kurus,
        son_odeme_gunu: gun,
        sakin_kasa_gorur: kasa,
        hatirlatma_acik: hatirlatma,
        aylik_rapor_acik: aylikRapor,
        otomatik_aidat: otomatik,
        logo_url,
      });
      toast(tr.settings.saved);
      router.back();
    } catch (e) {
      setErrors({ form: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={<Button title={tr.common.save} onPress={save} loading={saving} />}
      >
        <LogoPicker value={logo} onChange={setLogo} size={80} />
        <TextField
          label={tr.building.nameLabel}
          value={ad}
          onChangeText={setAd}
          error={errors.ad}
          maxLength={80}
        />
        <TextField
          label={tr.building.addressLabel}
          optional
          value={adres}
          onChangeText={setAdres}
          multiline
          style={styles.multiline}
        />
        <AppText variant="footnote" color="textSecondary" weight="600" style={styles.section}>
          {tr.settings.money.toLocaleUpperCase('tr-TR')}
        </AppText>
        <TextField
          label={tr.building.ibanLabel}
          optional
          value={iban}
          onChangeText={(t) => setIban(formatIban(t).slice(0, 32))}
          error={errors.iban}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <TextField
          label={tr.building.ibanOwnerLabel}
          optional
          value={ibanAlici}
          onChangeText={setIbanAlici}
        />
        <TextField
          label={tr.building.duesLabel}
          value={aidat}
          onChangeText={setAidat}
          error={errors.aidat}
          keyboardType="decimal-pad"
          suffix="₺"
          hint={tr.building.duesHint}
        />
        <Stepper
          label={tr.building.dueDayLabel}
          value={gun}
          min={1}
          max={28}
          onChange={setGun}
          format={(d) => tr.building.dueDayHint(d)}
        />
        <View style={styles.switches}>
          <ListSection header={tr.settings.privacy} footer={tr.settings.residentsSeeLedgerHint}>
            <SwitchRow title={tr.settings.residentsSeeLedger} value={kasa} onChange={setKasa} />
            <SwitchRow
              title={tr.settings.reminders}
              subtitle={tr.settings.remindersHint}
              value={hatirlatma}
              onChange={setHatirlatma}
            />
            <SwitchRow title={tr.settings.autoDues} value={otomatik} onChange={setOtomatik} />
            <SwitchRow
              title={tr.settings.monthlyReport}
              subtitle={tr.settings.monthlyReportHint}
              value={aylikRapor}
              onChange={setAylikRapor}
            />
          </ListSection>
        </View>
        {errors.form ? (
          <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
            {errors.form}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  multiline: { minHeight: 64, textAlignVertical: 'top' },
  section: { marginTop: spacing.lg, marginBottom: spacing.md, letterSpacing: 0.3 },
  switches: { marginTop: spacing.md, marginHorizontal: -spacing.xs },
});
