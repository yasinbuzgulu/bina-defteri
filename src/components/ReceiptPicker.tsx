import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, FileText } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/i18n/tr';
import { showActions } from '@/lib/actionSheet';
import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import type { PickedImage } from './LogoPicker';

const MAX_BYTES = 10 * 1024 * 1024;

export type ReceiptSource = 'camera' | 'library' | 'file';

/** Kamera, galeri ya da dosyalardan (PDF/görsel) tek bir dekont seçtirir. Vazgeçilirse null. */
export async function pickReceipt(source: ReceiptSource): Promise<PickedImage | 'tooLarge' | null> {
  if (source === 'file') {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
    });
    const a = res.canceled ? null : res.assets[0];
    if (!a) return null;
    if (a.size && a.size > MAX_BYTES) return 'tooLarge';
    return { uri: a.uri, mimeType: a.mimeType, name: a.name };
  }
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
  const a = res.canceled ? null : res.assets[0];
  return a ? { uri: a.uri, mimeType: a.mimeType } : null;
}

/**
 * Fiş/dekont: kamera, galeri ya da (allowDocument ile) PDF dosyası.
 * İzin, kullanıcı seçtiği anda istenir.
 */
export function ReceiptPicker({
  label,
  value,
  onChange,
  allowDocument = false,
  onTooLarge,
}: {
  label: string;
  value: PickedImage | null;
  onChange: (v: PickedImage | null) => void;
  allowDocument?: boolean;
  onTooLarge?: () => void;
}) {
  const { colors } = useTheme();
  const choose = async (source: ReceiptSource) => {
    const r = await pickReceipt(source);
    if (r === 'tooLarge') onTooLarge?.();
    else if (r) onChange(r);
  };
  const isPdf = !!value?.mimeType?.includes('pdf');
  const open = () =>
    showActions(label, [
      { label: tr.expense.receiptCamera, onPress: () => choose('camera') },
      { label: tr.expense.receiptLibrary, onPress: () => choose('library') },
      ...(allowDocument ? [{ label: tr.receipt.pickFile, onPress: () => choose('file') }] : []),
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
        accessibilityLabel={
          value
            ? allowDocument
              ? tr.receipt.change
              : tr.expense.receiptChange
            : allowDocument
              ? tr.receipt.add
              : tr.expense.receiptAdd
        }
        onPress={open}
        style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        {value && !isPdf ? (
          <Image source={{ uri: value.uri }} style={styles.thumb} contentFit="cover" />
        ) : (
          <View
            style={[styles.thumb, styles.placeholder, { backgroundColor: colors.surfaceMuted }]}
          >
            <Icon icon={isPdf ? FileText : Camera} size={22} color="textTertiary" />
          </View>
        )}
        <View style={styles.text}>
          <AppText variant="body" color="link">
            {value
              ? allowDocument
                ? tr.receipt.change
                : tr.expense.receiptChange
              : allowDocument
                ? tr.receipt.add
                : tr.expense.receiptAdd}
          </AppText>
          {value?.name ? (
            <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
              {value.name}
            </AppText>
          ) : null}
        </View>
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
  text: { flex: 1, gap: 2 },
});
