import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

import { AppText } from './AppText';

/** Daire numarası "kapı plakası" gibi küçük kare. */
export type UnitTileTone = 'success' | 'warning' | 'danger' | 'neutral';

export function UnitTile({
  name,
  size = 40,
  tone = 'neutral',
}: {
  name: string;
  size?: number;
  /** Durum tonu; yanında her zaman yazılı rozet olur. */
  tone?: UnitTileTone;
}) {
  const { colors } = useTheme();
  const bg =
    tone === 'success'
      ? colors.successSoft
      : tone === 'warning'
        ? colors.warningSoft
        : tone === 'danger'
          ? colors.dangerSoft
          : colors.surfaceMuted;
  const fg = tone === 'neutral' ? 'primary' : tone;
  const long = name.length > 3;
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: bg,
          borderColor: tone === 'neutral' ? colors.border : 'transparent',
        },
      ]}
      accessible={false}
    >
      <AppText
        variant={long ? 'caption' : 'headline'}
        weight="700"
        color={fg}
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
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
});
