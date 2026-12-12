import type { AndroidSymbol } from 'expo-symbols';
import type { LucideIcon } from 'lucide-react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

export type AppTab = {
  name: string;
  href: string;
  label: string;
  sf: SFSymbol;
  sfSelected?: SFSymbol;
  md: AndroidSymbol;
  icon: LucideIcon;
  badge?: string;
};

export type AppTabsProps = { tabs: AppTab[] };
