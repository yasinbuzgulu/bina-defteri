import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { z } from 'zod';

import { AppText, Button, Checkbox, KeyboardScreen, TextField } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { hitSlop, spacing } from '@/theme';

const schema = z.object({
  ad: z.string().trim().min(1, tr.auth.nameRequired).max(60),
  soyad: z.string().trim().min(1, tr.auth.nameRequired).max(60),
  telefon: z.string().trim().max(20).optional(),
  kvkk: z.boolean().refine((v) => v, tr.auth.consentRequired),
});
type Form = z.infer<typeof schema>;

export default function CompleteProfile() {
  const { userId, profile, profileComplete, refetchProfile } = useAuth();
  const [editing] = useState(profileComplete);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const soyadRef = useRef<ComponentRef<typeof TextInput>>(null);
  const telRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      ad: profile?.ad ?? '',
      soyad: profile?.soyad ?? '',
      telefon: profile?.telefon ?? '',
      kvkk: !!profile?.kvkk_onay_at,
    },
  });

  // Yönlendirme, güncel profil ekranlara ulaştıktan sonra yapılır; yoksa giriş kapısı eski profili görüp formu yeniden açıyordu.
  useEffect(() => {
    if (!saved || !profileComplete) return;
    if (editing) router.back();
    else router.replace('/');
  }, [saved, profileComplete, editing]);

  const onSubmit = handleSubmit(async (v) => {
    if (!userId) return;
    setSaving(true);
    setServerError(null);
    const { error } = await supabase
      .from('profiles')
      .update({
        ad: v.ad,
        soyad: v.soyad,
        telefon: v.telefon || null,
        kvkk_onay_at: profile?.kvkk_onay_at ?? new Date().toISOString(),
      })
      .eq('id', userId);
    if (error) {
      setSaving(false);
      setServerError(errorMessage(error));
      return;
    }
    await refetchProfile();
    setSaved(true);
  });

  const e = formState.errors;
  return (
    <KeyboardScreen
      headerOffset={100}
      footer={
        <Button
          title={editing ? tr.common.save : tr.auth.finish}
          onPress={() => onSubmit()}
          loading={saving}
          testID="finish"
        />
      }
    >
      {editing ? (
        <Stack.Screen
          options={{ title: tr.profile.editProfile, headerBackVisible: true, gestureEnabled: true }}
        />
      ) : null}
      <View style={styles.head}>
        <AppText variant="title1" accessibilityRole="header">
          {editing ? tr.profile.editProfile : tr.auth.profileTitle}
        </AppText>
        <AppText variant="body" color="textSecondary">
          {tr.auth.profileBody}
        </AppText>
      </View>
      <Controller
        control={control}
        name="ad"
        render={({ field }) => (
          <TextField
            label={tr.auth.firstName}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={e.ad?.message}
            textContentType="givenName"
            autoComplete="given-name"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => soyadRef.current?.focus()}
            submitBehavior="submit"
          />
        )}
      />
      <Controller
        control={control}
        name="soyad"
        render={({ field }) => (
          <TextField
            ref={soyadRef}
            label={tr.auth.lastName}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={e.soyad?.message}
            textContentType="familyName"
            autoComplete="family-name"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => telRef.current?.focus()}
            submitBehavior="submit"
          />
        )}
      />
      <Controller
        control={control}
        name="telefon"
        render={({ field }) => (
          <TextField
            ref={telRef}
            label={tr.auth.phone}
            optional
            hint={tr.auth.phoneHint}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder="05xx xxx xx xx"
          />
        )}
      />
      <Controller
        control={control}
        name="kvkk"
        render={({ field }) => (
          <Checkbox
            checked={field.value}
            onChange={field.onChange}
            label={tr.auth.consent}
            error={e.kvkk?.message}
          >
            <View style={styles.links}>
              {(
                [
                  ['kvkk', tr.auth.consentLink],
                  ['sartlar', tr.profile.terms],
                  ['gizlilik', tr.profile.privacy],
                ] as const
              ).map(([doc, label]) => (
                <Pressable
                  key={doc}
                  accessibilityRole="link"
                  hitSlop={hitSlop}
                  onPress={() => router.push({ pathname: '/hukuki/[doc]', params: { doc } })}
                >
                  <AppText variant="footnote" color="link" weight="600">
                    {label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </Checkbox>
        )}
      />
      {serverError ? (
        <AppText variant="footnote" color="danger" style={styles.error}>
          {serverError}
        </AppText>
      ) : null}
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, marginBottom: spacing.xxl },
  error: { marginTop: spacing.md },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginLeft: 24 + spacing.md },
});
