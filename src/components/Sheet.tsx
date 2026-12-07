import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Sağ üstteki onay aksiyonu (iOS sheet düzeni: Vazgeç solda, onay sağda) */
  confirmTitle?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
};

/** iOS'ta native page sheet; diğer platformlarda alttan açılan panel. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  confirmTitle,
  onConfirm,
  confirmDisabled,
}: Props) {
  const { colors } = useTheme();
  const isIOS = Platform.OS === 'ios';
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={isIOS ? 'pageSheet' : 'overFullScreen'}
      transparent={!isIOS}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.flex,
          !isIOS && { backgroundColor: colors.overlay, justifyContent: 'flex-end' },
        ]}
      >
        {!isIOS && <Pressable style={styles.flex} onPress={onClose} accessibilityLabel="Kapat" />}
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.panel,
            { backgroundColor: colors.background },
            isIOS ? styles.flex : styles.floating,
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.hairline }]}>
            <Button title="Vazgeç" variant="plain" size="medium" onPress={onClose} />
            <AppText variant="headline" numberOfLines={1} style={styles.title}>
              {title}
            </AppText>
            {confirmTitle ? (
              <Button
                title={confirmTitle}
                variant="plain"
                size="medium"
                onPress={onConfirm}
                disabled={confirmDisabled}
              />
            ) : (
              <View style={styles.spacer} />
            )}
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: { overflow: 'hidden' },
  floating: { maxHeight: '85%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flex: 1, textAlign: 'center' },
  spacer: { width: 72 },
  content: { padding: spacing.lg, paddingBottom: spacing.huge },
});
