import { createElement } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = { label: string; value: string; onChange: (iso: string) => void; style?: ViewStyle };

/** Web önizlemesi: tarayıcının tarih alanı. */
export function DateField({ label, value, onChange, style }: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
    >
      <AppText variant="body">{label}</AppText>
      {createElement('input', {
        type: 'date',
        value,
        'aria-label': label,
        onChange: (e: { target: { value: string } }) => e.target.value && onChange(e.target.value),
        style: {
          border: 'none',
          fontSize: 17,
          color: colors.primary,
          background: 'transparent',
          fontFamily: 'inherit',
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: minTouch + 6,
    marginBottom: spacing.lg,
  },
});
