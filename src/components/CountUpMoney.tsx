import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { formatMoney } from '@/lib/money';

import { AppText, type AppTextProps } from './AppText';

type Props = Omit<AppTextProps, 'children'> & {
  /** kuruş (tam sayı) */
  value: number;
  decimals?: boolean;
  duration?: number;
};

/**
 * Tutar ilk göründüğünde 0'dan sayarak gelir (yalnız gösterim; ara değerler tam sayı kuruştur).
 * "Hareketi azalt" açıksa doğrudan son değeri gösterir. Ekran okuyucu her zaman son değeri okur.
 */
export function CountUpMoney({ value, decimals = false, duration = 700, ...rest }: Props) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const start = from.current;
    from.current = value;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce || start === value) {
          setShown(value);
          return;
        }
        const t0 = Date.now();
        const tick = () => {
          const t = Math.min(1, (Date.now() - t0) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setShown(start + Math.round((value - start) * eased));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  const final = formatMoney(value, { decimals });
  return (
    <AppText tabular accessibilityLabel={final} {...rest}>
      {formatMoney(shown, { decimals })}
    </AppText>
  );
}
