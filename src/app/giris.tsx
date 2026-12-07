import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { AppText, BrandMark, Button, KeyboardScreen, TextField } from '@/components';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { DEMO_EMAIL, supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

const schema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: tr.auth.emailInvalid })),
});
type Form = z.infer<typeof schema>;

/** GR-01: e-posta ile giriş kodu iste. Demo e-postası kod göndermez; sabit kodla girer. */
export default function SignIn() {
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError(null);
    if (email === DEMO_EMAIL) {
      router.push({ pathname: '/kod', params: { email } });
      return;
    }
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    setSending(false);
    if (error) {
      setServerError(errorMessage(error));
      return;
    }
    router.push({ pathname: '/kod', params: { email } });
  });

  return (
    <KeyboardScreen
      edges={['top', 'bottom']}
      footer={
        <>
          <Button
            title={tr.auth.sendCode}
            onPress={onSubmit}
            loading={sending}
            testID="send-code"
          />
          <AppText variant="footnote" color="textSecondary" align="center">
            {tr.auth.noPassword}
          </AppText>
        </>
      }
    >
      <View style={styles.hero}>
        <BrandMark size={76} variant="tile" />
        <AppText variant="largeTitle" style={styles.title} accessibilityRole="header">
          {tr.auth.welcomeTitle}
        </AppText>
        <AppText variant="body" color="textSecondary">
          {tr.auth.welcomeBody}
        </AppText>
      </View>
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            label={tr.auth.emailLabel}
            placeholder={tr.auth.emailPlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={formState.errors.email?.message ?? serverError ?? undefined}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            onSubmitEditing={() => onSubmit()}
            testID="email"
          />
        )}
      />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.md, paddingTop: spacing.huge, paddingBottom: spacing.xxxl },
  title: { marginTop: spacing.lg },
});
