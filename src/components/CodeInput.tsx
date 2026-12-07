import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { radius, spacing, type as typeScale, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = {
  value: string;
  onChangeText: (v: string) => void;
  length?: number;
  /** Harf de kabul eder (davet kodu). Varsayılan: yalnız rakam. */
  alphanumeric?: boolean;
  error?: boolean;
  accessibilityLabel: string;
  autoFocus?: boolean;
  testID?: string;
};

/**
 * Tek gizli TextInput üzerinde kutucuklu kod girişi. iOS'ta SMS/e-posta kodu otomatik doldurma
 * (oneTimeCode) ve yapıştırma çalışır.
 */
export const CodeInput = forwardRef<ComponentRef<typeof TextInput>, Props>(function CodeInput(
  { value, onChangeText, length = 6, alphanumeric, error, accessibilityLabel, autoFocus, testID },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [inputRef, setInputRef] = useState<ComponentRef<typeof TextInput> | null>(null);
  const chars = value.split('');
  return (
    <Pressable onPress={() => inputRef?.focus()} accessible={false}>
      <View style={styles.row}>
        {Array.from({ length }).map((_, i) => {
          const active =
            focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <View
              key={i}
              style={[
                styles.cell,
                length > 6 && styles.cellNarrow,
                {
                  backgroundColor: colors.surface,
                  borderColor: error ? colors.danger : active ? colors.primary : colors.border,
                  borderWidth: active || error ? 2 : 1,
                },
              ]}
            >
              <AppText variant={length > 6 ? 'title3' : 'title2'} tabular align="center">
                {chars[i] ?? ''}
              </AppText>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={(r) => {
          setInputRef(r);
          if (typeof ref === 'function') ref(r);
          else if (ref) ref.current = r;
        }}
        testID={testID}
        value={value}
        onChangeText={(t) => {
          const cleaned = alphanumeric
            ? t.replace(/[^0-9a-zA-Z]/g, '').toLocaleUpperCase('en-US')
            : t.replace(/\D/g, '');
          onChangeText(cleaned.slice(0, length));
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        keyboardType={alphanumeric ? 'default' : 'number-pad'}
        autoCapitalize={alphanumeric ? 'characters' : 'none'}
        autoCorrect={false}
        textContentType={alphanumeric ? 'none' : 'oneTimeCode'}
        autoComplete={alphanumeric ? 'off' : 'one-time-code'}
        maxLength={length + 4}
        accessibilityLabel={accessibilityLabel}
        caretHidden
        style={[styles.hidden, typeScale.body]}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  cell: {
    flex: 1,
    maxWidth: 52,
    height: 60,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellNarrow: { maxWidth: 40, height: 54 },
  hidden: {
    position: 'absolute',
    opacity: 0.011,
    width: '100%',
    height: '100%',
    color: 'transparent',
  },
});
