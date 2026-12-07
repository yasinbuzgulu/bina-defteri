import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { hitSlop, minTouch } from '@/theme';

import { Icon } from './Icon';

/** Gezinme çubuğu ikon butonu; erişilebilirlik etiketi zorunlu. */
export function HeaderIconButton({
  icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={hitSlop}
      style={styles.btn}
    >
      <Icon icon={icon} size={22} color="primary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minWidth: minTouch - 8,
    minHeight: minTouch - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
