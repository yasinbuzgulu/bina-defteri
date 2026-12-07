import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
};

/** iOS tarzı sayı adımlayıcı (ör. son ödeme günü 1–28). */
export function Stepper({ label, value, min, max, onChange, format, hint }: Props) {
  const { colors } = useTheme();
  const btn = (dir: -1 | 1) => {
    const disabled = dir < 0 ? value <= min : value >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'Azalt' : 'Artır'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(value + dir)}
        style={[styles.btn, { backgroundColor: colors.surfaceMuted, opacity: disabled ? 0.4 : 1 }]}
      >
        <Icon icon={dir < 0 ? Minus : Plus} size={20} color="primary" />
      </Pressable>
    );
  };
  return (
    <View style={styles.wrap}>
      <AppText variant="subhead" weight="600">
        {label}
      </AppText>
      <View
        style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: format ? format(value) : String(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'increment' && value < max) onChange(value + 1);
          if (e.nativeEvent.actionName === 'decrement' && value > min) onChange(value - 1);
        }}
      >
        {btn(-1)}
        <AppText variant="headline" tabular align="center" style={styles.value}>
          {format ? format(value) : value}
        </AppText>
        {btn(1)}
      </View>
      {hint ? (
        <AppText variant="footnote" color="textSecondary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2, marginBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.xs,
    gap: spacing.sm,
  },
  btn: {
    width: minTouch,
    height: minTouch,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { flex: 1 },
});
