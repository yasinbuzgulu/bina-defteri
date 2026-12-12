import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tr } from '@/i18n/tr';
import { subscribeDialog, type DialogRequest } from '@/lib/dialogStore';
import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { TextField } from './TextField';

// Android'in uyarı kutusu en fazla üç düğme gösterir ve metin soramaz; menüler ve sorular burada açılır.
export function DialogHost() {
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [text, setText] = useState('');
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(
    () =>
      subscribeDialog((d) => {
        setText('');
        setDialog(d);
      }),
    [],
  );
  if (!dialog) return null;
  const close = () => setDialog(null);
  const run = (fn: () => void) => {
    close();
    fn();
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={close}
        accessibilityLabel={tr.common.cancel}
      />
      <View
        testID="dialog"
        style={[
          styles.card,
          { backgroundColor: colors.surface, paddingBottom: insets.bottom + spacing.md },
        ]}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <AppText variant="headline" accessibilityRole="header">
            {dialog.title}
          </AppText>
          {dialog.message ? (
            <AppText variant="subhead" color="textSecondary">
              {dialog.message}
            </AppText>
          ) : null}
          {dialog.kind === 'actions' ? (
            [...dialog.actions, { label: tr.common.cancel, onPress: () => {} }].map((a, i) => (
              <Pressable
                key={`${i}-${a.label}`}
                accessibilityRole="button"
                onPress={() => run(a.onPress)}
                style={[styles.row, { borderTopColor: colors.border }]}
              >
                <AppText
                  variant="body"
                  weight="600"
                  color={'destructive' in a && a.destructive ? 'danger' : 'primary'}
                >
                  {a.label}
                </AppText>
              </Pressable>
            ))
          ) : (
            <>
              <TextField
                label={dialog.title}
                value={text}
                onChangeText={setText}
                placeholder={dialog.fallback}
                autoFocus
                testID="dialog-input"
              />
              <View style={styles.buttons}>
                <Button title={tr.common.cancel} variant="plain" size="medium" onPress={close} />
                <Button
                  title={dialog.confirmLabel}
                  variant="destructive"
                  size="medium"
                  onPress={() => run(() => dialog.onSubmit(text.trim() || dialog.fallback))}
                />
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '80%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  content: { padding: spacing.lg, gap: spacing.sm },
  row: { minHeight: minTouch, justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
