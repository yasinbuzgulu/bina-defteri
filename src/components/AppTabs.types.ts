import type { LucideIcon } from 'lucide-react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

export type AppTab = {
  name: string;
  href: string;
  label: string;
  sf: SFSymbol;
  sfSelected?: SFSymbol;
  icon: LucideIcon;
  badge?: string;
};

export type AppTabsProps = { tabs: AppTab[] };
