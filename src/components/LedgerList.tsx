import { ArrowDownLeft, FileText } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { LedgerEntry } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { formatDate, formatPeriod, toISODate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Tables, Views } from '@/lib/supabase';
import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Badge, type BadgeStatus } from './Badge';
import { ListRow } from './ListRow';
import { ListSection } from './ListSection';

export function chargeStatus(c: Views<'charge_balances'>, today = toISODate()): BadgeStatus {
  if (c.iptal_at) return 'iptal';
  if ((c.kalan ?? 0) <= 0) return 'odendi';
  if ((c.son_odeme ?? '') < today) return 'gecikti';
  return 'bekliyor';
}

export function chargeTitle(c: Views<'charge_balances'>): string {
  if (c.tip === 'aidat') return `${tr.units.charge.aidat} · ${formatPeriod(c.donem ?? '')}`;
  return c.aciklama || tr.units.charge.ek;
}

/** Borç ve ödemelerin tek listede, yeniden eskiye gösterimi. */
export function LedgerList({
  entries,
  header,
  onPaymentPress,
}: {
  entries: LedgerEntry[];
  header?: string;
  onPaymentPress?: (p: Tables<'payments'>) => void;
}) {
  if (entries.length === 0) {
    return (
      <ListSection header={header}>
        <ListRow title={tr.units.ledgerEmpty} />
      </ListSection>
    );
  }
  return (
    <ListSection header={header}>
      {entries.map((e) =>
        e.kind === 'charge' ? (
          <ChargeRow key={`c-${e.id}`} c={e.charge} />
        ) : (
          <PaymentRow key={`p-${e.id}`} e={e} onPress={onPaymentPress} />
        ),
      )}
    </ListSection>
  );
}

function ChargeRow({ c, isLast }: { c: Views<'charge_balances'>; isLast?: boolean }) {
  const status = chargeStatus(c);
  const kalan = c.kalan ?? 0;
  const partial = status !== 'odendi' && status !== 'iptal' && (c.odenen ?? 0) > 0;
  return (
    <ListRow
      isLast={isLast}
      icon={FileText}
      title={chargeTitle(c)}
      subtitle={
        partial
          ? `${tr.home.dueOn(formatDate(c.son_odeme ?? ''))} · ${tr.history.remaining(formatMoney(kalan))}`
          : tr.home.dueOn(formatDate(c.son_odeme ?? ''))
      }
      right={
        <View style={styles.right}>
          <AppText
            variant="subhead"
            weight="600"
            tabular
            color={status === 'iptal' ? 'textTertiary' : 'text'}
            style={status === 'iptal' ? styles.strike : undefined}
          >
            {formatMoney(c.tutar ?? 0)}
          </AppText>
          <Badge status={status} />
        </View>
      }
    />
  );
}

function PaymentRow({
  e,
  isLast,
  onPress,
}: {
  e: Extract<LedgerEntry, { kind: 'payment' }>;
  isLast?: boolean;
  onPress?: (p: Tables<'payments'>) => void;
}) {
  const p = e.payment;
  const status: BadgeStatus | null =
    p.durum === 'onay_bekliyor'
      ? 'onayBekliyor'
      : p.durum === 'reddedildi'
        ? 'reddedildi'
        : p.durum === 'iptal'
          ? 'iptal'
          : null;
  const who = p.odeyen_ad ? ` · ${p.odeyen_ad}` : '';
  return (
    <ListRow
      isLast={isLast}
      icon={ArrowDownLeft}
      iconColor="success"
      iconBg="successSoft"
      onPress={onPress && p.durum === 'onaylandi' ? () => onPress(p) : undefined}
      chevron={false}
      title={`Ödeme · ${tr.units.paymentMethod[p.yontem]}`}
      subtitle={`${formatDate(p.tarih)}${who}${p.ret_nedeni ? ` · ${p.ret_nedeni}` : ''}`}
      right={
        <View style={styles.right}>
          <AppText
            variant="subhead"
            weight="600"
            tabular
            color={status ? 'textTertiary' : 'success'}
            style={p.durum === 'iptal' || p.durum === 'reddedildi' ? styles.strike : undefined}
          >
            {`+${formatMoney(p.tutar)}`}
          </AppText>
          {status ? <Badge status={status} /> : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  right: { alignItems: 'flex-end', gap: spacing.xs, marginLeft: spacing.sm },
  strike: { textDecorationLine: 'line-through' },
});
