import { Text, type TextProps, type TextStyle } from 'react-native';

import { type ThemeColors, type TypeVariant, type as typeScale, useTheme } from '@/theme';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: keyof ThemeColors;
  /** Tema dışı sabit renk (ör. koyu karo üstünde beyaz). */
  rawColor?: string;
  tabular?: boolean;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
};

export function AppText({
  variant = 'body',
  color = 'text',
  rawColor,
  tabular,
  align,
  weight,
  style,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={2}
      {...rest}
      style={[
        typeScale[variant],
        { color: rawColor ?? colors[color] },
        tabular && { fontVariant: ['tabular-nums'] },
        align && { textAlign: align },
        weight && { fontWeight: weight },
        style,
      ]}
    />
  );
}
