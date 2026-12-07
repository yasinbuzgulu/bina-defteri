import type { LucideIcon } from 'lucide-react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

export type AppTab = {
  /** Rota klasörünün adı (ör. "ana"). */
  name: string;
  href: string;
  label: string;
  sf: SFSymbol;
  sfSelected?: SFSymbol;
  /** Web yedeği için ikon. */
  icon: LucideIcon;
  badge?: string;
};

export type AppTabsProps = { tabs: AppTab[] };
