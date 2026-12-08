import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

/** Ad soyaddan baş harfler. */
export function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toLocaleUpperCase('tr-TR'))
      .join('') || '?'
  );
}

/** Yuvarlak kişi avatarı (baş harfler). Dekoratiftir; adı yanında yazılıdır. */
export function PersonAvatar({
  name,
  size = 36,
  inverted,
}: {
  name: string;
  size?: number;
  /** Koyu zemin üstünde: beyaz daire, lacivert harf. */
  inverted?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const bg = inverted ? '#FFFFFF' : scheme === 'dark' ? colors.surfaceMuted : colors.primary + '14';
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <AppText
        variant={size >= 56 ? 'title2' : size >= 40 ? 'headline' : 'footnote'}
        weight="700"
        rawColor={inverted ? colors.heroFrom : undefined}
        color="primary"
        maxFontSizeMultiplier={1.2}
      >
        {initialsOf(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
