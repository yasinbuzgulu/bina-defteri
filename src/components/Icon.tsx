import type { LucideIcon } from 'lucide-react-native';

import { type ThemeColors, useTheme } from '@/theme';

type Props = {
  icon: LucideIcon;
  size?: number;
  color?: keyof ThemeColors;
  rawColor?: string;
  strokeWidth?: number;
};

export function Icon({
  icon: IconComponent,
  size = 22,
  color = 'text',
  rawColor,
  strokeWidth = 1.9,
}: Props) {
  const { colors } = useTheme();
  return <IconComponent size={size} color={rawColor ?? colors[color]} strokeWidth={strokeWidth} />;
}
