import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

import { AppText } from './AppText';

/** Apartman logosu; yoksa baş harfler. */
export function BuildingAvatar({
  name,
  uri,
  size = 36,
}: {
  name: string;
  uri?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('tr-TR'))
    .join('');
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, backgroundColor: colors.primary, borderRadius: radius.sm + 2 },
      ]}
      accessible={false}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <AppText variant="subhead" weight="700" color="onPrimary" maxFontSizeMultiplier={1.2}>
          {initials}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
