import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, Button, CodeInput, KeyboardScreen, ModalCancel } from '@/components';
import { INVITE_CODE_RE, normalizeInviteCode } from '@/features/invites/api';
import { tr } from '@/i18n/tr';
import { spacing } from '@/theme';

/** DV-02: "Davet kodum var" — 8 karakterli kodu elle gir. */
export default function EnterInviteCode() {
  const [code, setCode] = useState('');
  const valid = INVITE_CODE_RE.test(code);
  const go = (c = code) => {
    if (!INVITE_CODE_RE.test(c)) return;
    router.push({ pathname: '/davet/[kod]', params: { kod: c } });
  };
  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={tr.invite.lookUp}
            onPress={() => go()}
            disabled={!valid}
            testID="lookup-invite"
          />
        }
      >
        <AppText variant="body" color="textSecondary" style={styles.lead}>
          {tr.invite.joinBody}
        </AppText>
        <CodeInput
          value={code}
          length={8}
          alphanumeric
          autoFocus
          accessibilityLabel={tr.invite.joinTitle}
          onChangeText={(v) => {
            const c = normalizeInviteCode(v);
            setCode(c);
            if (c.length === 8 && INVITE_CODE_RE.test(c)) go(c);
          }}
          testID="invite-code-input"
        />
        {code.length === 8 && !valid ? (
          <AppText variant="footnote" color="danger" align="center" style={styles.err}>
            {tr.errors.davet_bulunamadi}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.xxl },
  err: { marginTop: spacing.md },
});
