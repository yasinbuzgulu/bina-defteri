import { formatMoney } from '@/lib/money';

import { AppText, type AppTextProps } from './AppText';

type Props = Omit<AppTextProps, 'children'> & { kurus: number; decimals?: boolean };

export function MoneyText({ kurus, decimals = true, variant = 'headline', ...rest }: Props) {
  const text = formatMoney(kurus, { decimals });
  return (
    <AppText variant={variant} tabular accessibilityLabel={text.replace('₺', 'lira')} {...rest}>
      {text}
    </AppText>
  );
}
