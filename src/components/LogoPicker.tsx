import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/i18n/tr';
import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type PickedImage = { uri: string; mimeType?: string | null; name?: string | null };

/** Kare logo/fotoğraf seçici. İzin, kullanıcı dokunduğunda sistem seçicisiyle istenir. */
export function LogoPicker({
  value,
  onChange,
  size = 96,
}: {
  value: PickedImage | string | null | undefined;
  onChange: (v: PickedImage) => void;
  size?: number;
}) {
  const { colors } = useTheme();
  const uri = typeof value === 'string' ? value : value?.uri;
  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0])
      onChange({ uri: res.assets[0].uri, mimeType: res.assets[0].mimeType });
  };
  return (
    <Pressable
      onPress={pick}
      accessibilityRole="button"
      accessibilityLabel={uri ? tr.building.logoChange : tr.building.logoAdd}
      style={styles.wrap}
    >
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: radius.xl,
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
          },
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" />
        ) : (
          <Icon icon={Camera} size={28} color="textTertiary" />
        )}
      </View>
      <AppText variant="subhead" color="link" weight="600">
        {uri ? tr.building.logoChange : tr.building.logoAdd}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xxl },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
