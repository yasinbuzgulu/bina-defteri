/**
 * Bina Defteri tasarım token'ları. "Defter" motifi: sıcak kâğıt zemin, mürekkep lacivert,
 * yalnız birincil aksiyonda kehribar. Durum renkleri her zaman yazıyla birlikte kullanılır.
 */
import { Platform, type TextStyle } from 'react-native';

export const palette = {
  ink900: '#12243F',
  ink800: '#1B355C', // logo laciverti — ana renk
  ink700: '#2A4A77',
  amber: '#E89C34', // logo kehribarı — yalnız birincil buton
  amberDeep: '#8F5400',
  amberSoft: '#FCEFD9',
  green: '#1E7A4C',
  greenSoft: '#E3F3EA',
  red: '#B3261E',
  redSoft: '#FBE6E4',
  paper: '#FAF8F4',
  paperDeep: '#F3EFE7',
  white: '#FFFFFF',
} as const;

export type ColorScheme = 'light' | 'dark';

const lightColorsDef = {
  background: palette.paper,
  surface: palette.white,
  surfaceMuted: palette.paperDeep,
  text: palette.ink900,
  textSecondary: '#4E5D73',
  textTertiary: '#6E7A8C',
  border: '#E3DCCF',
  hairline: '#ECE7DC',
  primary: palette.ink800,
  onPrimary: palette.white,
  accent: palette.amber,
  onAccent: palette.ink900,
  link: palette.ink700,
  success: palette.green,
  successSoft: palette.greenSoft,
  warning: palette.amberDeep,
  warningSoft: palette.amberSoft,
  danger: palette.red,
  dangerSoft: palette.redSoft,
  skeleton: '#ECE7DD',
  overlay: 'rgba(18, 36, 63, 0.35)',
  heroFrom: palette.ink800,
  heroTo: '#24487A',
  onHero: palette.white,
  onHeroMuted: 'rgba(255,255,255,0.75)',
};

export type ThemeColors = { [K in keyof typeof lightColorsDef]: string };
export const lightColors: ThemeColors = lightColorsDef;

export const darkColors: ThemeColors = {
  background: '#0D1522',
  surface: '#152033',
  surfaceMuted: '#1C2A40',
  text: '#EEF1F6',
  textSecondary: '#B4BFCF',
  textTertiary: '#8C98AB',
  border: '#2A3A52',
  hairline: '#223149',
  primary: '#9DBBE6',
  onPrimary: '#0D1522',
  accent: palette.amber,
  onAccent: palette.ink900,
  link: '#9DBBE6',
  success: '#6FCF97',
  successSoft: '#163626',
  warning: '#F2B860',
  warningSoft: '#3A2A12',
  danger: '#F2867E',
  dangerSoft: '#3B1A18',
  skeleton: '#1F2C42',
  overlay: 'rgba(0,0,0,0.5)',
  heroFrom: '#1E3A64',
  heroTo: '#12243F',
  onHero: '#FFFFFF',
  onHeroMuted: 'rgba(255,255,255,0.72)',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

/** iOS metin stilleri (Dynamic Type ile ölçeklenir). */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.37 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.36 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: 0.35 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: 0.38 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.41 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.41 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.32 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.24 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.6 },
  amount: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -0.6 },
  amountSmall: { fontSize: 20, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

export const minTouch = 44;
export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#12243F',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  android: { elevation: 1 },
  default: { boxShadow: '0 1px 8px rgba(18,36,63,0.06)' },
});
