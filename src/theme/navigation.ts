import type { ThemeColors } from './tokens';

/** Native stack başlıkları: kâğıt zemin, çizgisiz, lacivert vurgu. */
export function stackScreenOptions({ colors }: { colors: ThemeColors }) {
  return {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    headerLargeTitleStyle: { color: colors.text },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: { backgroundColor: colors.background },
  };
}
