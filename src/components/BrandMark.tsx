import Svg, { Path, Rect } from 'react-native-svg';

const D = {
  cornice: 'M403,270H851V338H403Z',
  body: 'M444,338H810V860H444Z',
  windows:
    'M516,367h76v74h-76zM662,367h76v74h-76zM516,480h76v74h-76zM662,480h76v74h-76zM516,593h76v74h-76zM662,593h76v74h-76z',
  door: 'M572,716h109v200h-109z',
  pageTop:
    'M255,738C430,732 560,800 627,905C694,800 824,732 999,738L1110,915C930,882 740,890 627,985C514,890 324,882 143,915Z',
  pageBottom:
    'M137,943C330,905 520,920 627,985C734,920 924,905 1115,943L1115,995C930,958 740,965 627,1037C514,965 324,958 137,995Z',
};

const NAVY = '#1B355C';
const AMBER = '#E89C34';
const CREAM = '#FDF7E8';

type Props = { size?: number; variant?: 'light' | 'dark' | 'tile' };

/**
 * Bina Defteri marka işareti (bina + açık defter). `tile`: lacivert kare ikon,
 * `light`: açık zemin için (lacivert sayfalar), `dark`: koyu zemin için (krem sayfalar).
 */
export function BrandMark({ size = 48, variant = 'light' }: Props) {
  if (variant === 'tile') {
    return (
      <Svg width={size} height={size} viewBox="0 0 1254 1254" accessibilityLabel="Bina Defteri">
        <Rect width={1254} height={1254} rx={280} fill={NAVY} />
        <Path d={D.cornice} fill={AMBER} />
        <Path d={D.body} fill={AMBER} />
        <Path d={D.windows} fill={NAVY} />
        <Path d={D.door} fill={NAVY} />
        <Path d={D.pageTop} fill={CREAM} />
        <Path d={D.pageBottom} fill={CREAM} />
      </Svg>
    );
  }
  const page = variant === 'light' ? NAVY : CREAM;
  const hole = variant === 'light' ? '#FFFFFF' : NAVY;
  return (
    <Svg
      width={size}
      height={(size * 800) / 1010}
      viewBox="120 250 1010 800"
      accessibilityLabel="Bina Defteri"
    >
      <Path d={D.cornice} fill={AMBER} />
      <Path d={D.body} fill={AMBER} />
      <Path d={D.windows} fill={hole} />
      <Path d={D.door} fill={hole} />
      <Path d={D.pageTop} fill={page} />
      <Path d={D.pageBottom} fill={page} />
    </Svg>
  );
}
