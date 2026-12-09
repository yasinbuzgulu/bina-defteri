import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { z } from 'zod';

import {
  AppText,
  BrandMark,
  Button,
  KeyboardScreen,
  ListRow,
  ListSection,
  TextField,
} from '@/components';
import { forgetEmail, getRecentEmails } from '@/features/auth/recentEmails';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { DEMO_EMAIL, supabase } from '@/lib/supabase';
import { minTouch, spacing, useTheme } from '@/theme';

const schema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: tr.auth.emailInvalid })),
});
type Form = z.infer<typeof schema>;

export default function SignIn() {
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    getRecentEmails().then(setRecent);
  }, []);

  const onSubmit = handleSubmit(({ email }) => sendCode(email));

  const sendCode = async (email: string) => {
    if (sending) return;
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
    // Aynı adrese 60 saniye içinde ikinci kod istenince Supabase 429 döner; ilk kod geçerli olduğu için kod ekranına geçilir.
    if (error && error.code !== 'over_email_send_rate_limit') {
      setServerError(errorMessage(error));
      return;
    }
    router.push({ pathname: '/kod', params: { email } });
  };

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
      {recent.length ? (
        <ListSection header={tr.auth.recentTitle}>
          {recent.map((e, i) => (
            <RecentRow
              key={e}
              email={e}
              isLast={i === recent.length - 1}
              onPress={() => sendCode(e)}
              onRemove={() => forgetEmail(e).then(setRecent)}
            />
          ))}
        </ListSection>
      ) : null}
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

function RecentRow({
  email,
  isLast,
  onPress,
  onRemove,
}: {
  email: string;
  isLast: boolean;
  onPress: () => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={() => (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={tr.auth.removeRecent(email)}
          style={[styles.remove, { backgroundColor: colors.danger }]}
        >
          <AppText variant="headline" color="onPrimary">
            {tr.auth.remove}
          </AppText>
        </Pressable>
      )}
    >
      <View style={{ backgroundColor: colors.surface }}>
        <ListRow
          icon={UserRound}
          title={email}
          subtitle={tr.auth.recentHint}
          onPress={onPress}
          accessibilityLabel={tr.auth.continueAs(email)}
          isLast={isLast}
        />
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  remove: {
    minWidth: minTouch * 2,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { gap: spacing.md, paddingTop: spacing.huge, paddingBottom: spacing.xxxl },
  title: { marginTop: spacing.lg },
});
