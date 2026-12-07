import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

import { AppText } from './AppText';

/** Daire numarası "kapı plakası" gibi küçük kare. */
export function UnitTile({ name, size = 40 }: { name: string; size?: number }) {
  const { colors } = useTheme();
  const long = name.length > 3;
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
        },
      ]}
      accessible={false}
    >
      <AppText
        variant={long ? 'caption' : 'headline'}
        weight="700"
        color="primary"
        tabular
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.3}
      >
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
});
