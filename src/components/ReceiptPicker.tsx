import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/i18n/tr';
import { showActions } from '@/lib/actionSheet';
import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import type { PickedImage } from './LogoPicker';

/** Fiş/dekont fotoğrafı: kamera ya da galeri. İzin, kullanıcı seçtiği anda istenir. */
export function ReceiptPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: PickedImage | null;
  onChange: (v: PickedImage | null) => void;
}) {
  const { colors } = useTheme();
  const pick = async (camera: boolean) => {
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
    const res = camera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0])
      onChange({ uri: res.assets[0].uri, mimeType: res.assets[0].mimeType });
  };
  const open = () =>
    showActions(label, [
      { label: tr.expense.receiptCamera, onPress: () => pick(true) },
      { label: tr.expense.receiptLibrary, onPress: () => pick(false) },
      ...(value
        ? [{ label: tr.common.remove, destructive: true, onPress: () => onChange(null) }]
        : []),
    ]);
  return (
    <View style={styles.wrap}>
      <AppText variant="subhead" weight="600">
        {label}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? tr.expense.receiptChange : tr.expense.receiptAdd}
        onPress={open}
        style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        {value ? (
          <Image source={{ uri: value.uri }} style={styles.thumb} contentFit="cover" />
        ) : (
          <View
            style={[styles.thumb, styles.placeholder, { backgroundColor: colors.surfaceMuted }]}
          >
            <Icon icon={Camera} size={22} color="textTertiary" />
          </View>
        )}
        <AppText variant="body" color="link">
          {value ? tr.expense.receiptChange : tr.expense.receiptAdd}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2, marginBottom: spacing.lg },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: spacing.sm,
    minHeight: minTouch + 16,
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
