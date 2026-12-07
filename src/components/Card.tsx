import { Pressable, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { cardShadow, radius, spacing, useTheme } from '@/theme';

type Props = ViewProps & {
  padded?: boolean;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
};

export function Card({ padded = true, onPress, style, children, ...rest }: Props) {
  const { colors, scheme } = useTheme();
  const base = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.hairline,
      borderWidth: scheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    },
    scheme === 'light' && cardShadow,
    padded && styles.padded,
    style,
  ];
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={base} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg },
  padded: { padding: spacing.lg },
});
