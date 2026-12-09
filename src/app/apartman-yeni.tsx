import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  Button,
  KeyboardScreen,
  LogoPicker,
  ProgressSteps,
  Stepper,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import {
  formatIban,
  isValidTrIban,
  normalizeIban,
  useCreateBuilding,
} from '@/features/building/api';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { parseMoney } from '@/lib/money';
import { spacing } from '@/theme';

const TOTAL = 3;

/** AP-01: 3 adımlı apartman kurma. Yalnız ad zorunlu; diğer adımlar boş geçilebilir. */
export default function NewBuilding() {
  const [step, setStep] = useState(1);
  const [ad, setAd] = useState('');
  const [logo, setLogo] = useState<PickedImage | null>(null);
  const [adres, setAdres] = useState('');
  const [iban, setIban] = useState('');
  const [ibanAlici, setIbanAlici] = useState('');
  const [aidat, setAidat] = useState('');
  const [gun, setGun] = useState(10);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const ibanRef = useRef<ComponentRef<typeof TextInput>>(null);
  const aliciRef = useRef<ComponentRef<typeof TextInput>>(null);
  const create = useCreateBuilding();
  const { setActive } = useBuilding();
  const toast = useToast();

  const next = () => {
    if (step === 1) {
      if (!ad.trim()) return setErrors({ ad: tr.building.nameRequired });
    }
    if (step === 2) {
      if (iban.trim() && !isValidTrIban(iban)) return setErrors({ iban: tr.building.ibanInvalid });
    }
    setErrors({});
    if (step < TOTAL) setStep(step + 1);
    else submit();
  };

  const submit = () => {
    const kurus = aidat.trim() ? parseMoney(aidat) : 0;
    if (kurus === null) return setErrors({ aidat: tr.errors.gecersiz_tutar });
    create.mutate(
      {
        ad,
        adres,
        iban: iban.trim() ? normalizeIban(iban) : undefined,
        ibanAlici,
        varsayilanAidat: kurus,
        sonOdemeGunu: gun,
        logo,
      },
      {
        onSuccess: ({ id, logoFailed }) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setActive(id);
          toast(logoFailed ? tr.building.createdLogoFailed : tr.building.created);
          router.dismissAll();
          router.replace('/yonetici/ana');
          setTimeout(() => router.push('/daire-ekle'), 450);
        },
        onError: (e) => setErrors({ form: errorMessage(e) }),
      },
    );
  };

  const titles = [
    [tr.building.step1Title, tr.building.step1Body],
    [tr.building.step2Title, tr.building.step2Body],
    [tr.building.step3Title, tr.building.step3Body],
  ] as const;
  const [title, body] = titles[step - 1];

  return (
    <>
      <Stack.Screen
        options={{
          headerLeft: () =>
            step > 1 ? (
              <Button
                title={tr.common.back}
                variant="plain"
                size="small"
                onPress={() => setStep(step - 1)}
              />
            ) : (
              <Button
                title={tr.common.cancel}
                variant="plain"
                size="small"
                onPress={() => router.back()}
              />
            ),
        }}
      />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={step < TOTAL ? tr.common.continue : tr.building.create}
            onPress={next}
            loading={create.isPending}
            testID="wizard-next"
          />
        }
      >
        <ProgressSteps step={step} total={TOTAL} label={tr.building.step(step, TOTAL)} />
        <View style={styles.head}>
          <AppText variant="title2" accessibilityRole="header">
            {title}
          </AppText>
          <AppText variant="subhead" color="textSecondary">
            {body}
          </AppText>
        </View>

        {step === 1 ? (
          <>
            <LogoPicker value={logo} onChange={setLogo} />
            <TextField
              label={tr.building.nameLabel}
              placeholder={tr.building.namePlaceholder}
              value={ad}
              onChangeText={(t) => {
                setAd(t);
                if (errors.ad) setErrors({});
              }}
              error={errors.ad}
              autoCapitalize="words"
              autoFocus
              returnKeyType="next"
              onSubmitEditing={next}
              maxLength={80}
              testID="building-name"
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <TextField
              label={tr.building.addressLabel}
              optional
              placeholder={tr.building.addressPlaceholder}
              value={adres}
              onChangeText={setAdres}
              multiline
              textContentType="fullStreetAddress"
              style={styles.multiline}
            />
            <TextField
              ref={ibanRef}
              label={tr.building.ibanLabel}
              optional
              placeholder="TR00 0000 0000 0000 0000 0000 00"
              hint={tr.building.ibanHint}
              value={iban}
              onChangeText={(t) => {
                setIban(formatIban(t).slice(0, 32));
                if (errors.iban) setErrors({});
              }}
              error={errors.iban}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => aliciRef.current?.focus()}
              submitBehavior="submit"
            />
            <TextField
              ref={aliciRef}
              label={tr.building.ibanOwnerLabel}
              optional
              value={ibanAlici}
              onChangeText={setIbanAlici}
              autoCapitalize="words"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={next}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <TextField
              label={tr.building.duesLabel}
              placeholder="1.500"
              suffix="₺"
              hint={tr.building.duesHint}
              value={aidat}
              onChangeText={(t) => {
                setAidat(t);
                if (errors.aidat) setErrors({});
              }}
              error={errors.aidat}
              keyboardType="decimal-pad"
              autoFocus
              testID="building-dues"
            />
            <Stepper
              label={tr.building.dueDayLabel}
              value={gun}
              min={1}
              max={28}
              onChange={setGun}
              format={(d) => tr.building.dueDayHint(d)}
            />
          </>
        ) : null}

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
  head: { gap: spacing.xs + 2, marginBottom: spacing.xxl },
  multiline: { minHeight: 64, textAlignVertical: 'top' },
});
