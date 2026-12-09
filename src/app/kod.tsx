import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, CodeInput, KeyboardScreen } from '@/components';
import { rememberEmail } from '@/features/auth/recentEmails';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { DEMO_CODE, DEMO_EMAIL, supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

const RESEND_SECONDS = 60;

/** GR-01: 6 haneli kodu doğrula. 6. hane girilince kendiliğinden dener. */
export default function VerifyCode() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [notice, setNotice] = useState<string | null>(null);
  const lastTried = useRef('');

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const verify = async (value: string) => {
    if (value.length !== 6 || verifying) return;
    lastTried.current = value;
    setVerifying(true);
    setError(null);
    const { error: err } =
      email === DEMO_EMAIL
        ? value === DEMO_CODE
          ? await supabase.auth.signInWithPassword({ email, password: value })
          : { error: new Error('invalid otp') }
        : await supabase.auth.verifyOtp({ email, token: value, type: 'email' });
    setVerifying(false);
    if (err) {
      setError(errorMessage(err));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    rememberEmail(email).catch(() => undefined);
    router.dismissAll();
    router.replace('/');
  };

  const onChange = (v: string) => {
    setCode(v);
    if (error) setError(null);
    if (v.length === 6 && v !== lastTried.current) verify(v);
  };

  const resend = async () => {
    setNotice(null);
    setError(null);
    if (email !== DEMO_EMAIL) {
      const { error: err } = await supabase.auth.signInWithOtp({ email });
      if (err) {
        setError(errorMessage(err));
        return;
      }
    }
    setLeft(RESEND_SECONDS);
    setNotice(tr.auth.resent);
  };

  return (
    <KeyboardScreen
      headerOffset={100}
      footer={
        <Button
          title={tr.auth.verify}
          onPress={() => verify(code)}
          loading={verifying}
          disabled={code.length !== 6}
          testID="verify"
        />
      }
    >
      <View style={styles.head}>
        <AppText variant="title1" accessibilityRole="header">
          {tr.auth.codeTitle}
        </AppText>
        <AppText variant="body" color="textSecondary">
          {tr.auth.codeBody(email)}
        </AppText>
      </View>
      <CodeInput
        value={code}
        onChangeText={onChange}
        error={!!error}
        accessibilityLabel={tr.auth.codeLabel}
        autoFocus
        testID="code"
      />
      <View style={styles.messages}>
        {error ? (
          <AppText
            variant="footnote"
            color="danger"
            align="center"
            accessibilityLiveRegion="polite"
          >
            {error}
          </AppText>
        ) : notice ? (
          <AppText
            variant="footnote"
            color="success"
            align="center"
            accessibilityLiveRegion="polite"
          >
            {notice}
          </AppText>
        ) : null}
      </View>
      <View style={styles.links}>
        {left > 0 ? (
          <AppText variant="subhead" color="textTertiary" align="center">
            {tr.auth.resendIn(left)}
          </AppText>
        ) : (
          <Button title={tr.auth.resend} variant="plain" size="medium" onPress={resend} />
        )}
        <Button
          title={tr.auth.wrongEmail}
          variant="plain"
          size="medium"
          onPress={() => router.back()}
        />
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, marginBottom: spacing.xxl },
  messages: { minHeight: 40, justifyContent: 'center', paddingVertical: spacing.sm },
  links: { alignItems: 'center', gap: spacing.xs },
});
