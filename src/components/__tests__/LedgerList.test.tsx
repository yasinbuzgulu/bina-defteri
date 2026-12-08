import { fireEvent, render, screen } from '@testing-library/react-native';

import { chargeStatus, LedgerList } from '@/components/LedgerList';
import type { LedgerEntry } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { charge, payment } from '@/test/factories';
import { ThemeProvider } from '@/theme';

const c = (donem: string, o = {}) => charge(donem, o) as any;
const p = (o = {}) => payment(o) as any;
const ch = (x: any): LedgerEntry => ({ kind: 'charge', id: x.id, date: x.son_odeme, charge: x });
const pay = (x: any): LedgerEntry => ({ kind: 'payment', id: x.id, date: x.tarih, payment: x });

const show = (entries: LedgerEntry[], props: Partial<Parameters<typeof LedgerList>[0]> = {}) =>
  render(
    <ThemeProvider>
      <LedgerList entries={entries} {...props} />
    </ThemeProvider>,
  );

describe('chargeStatus', () => {
  const today = '2026-12-08';
  it('iptal her şeyden önce gelir', () => {
    expect(chargeStatus(c('2026-10', { iptal_at: '2026-11-01' }), today)).toBe('iptal');
  });
  it('kalan sıfırsa ödendi', () => {
    expect(chargeStatus(c('2026-10', { odenen: 150000 }), today)).toBe('odendi');
  });
  it('son ödeme geçtiyse gecikti, gün bugünse henüz değil', () => {
    expect(chargeStatus(c('2026-11'), today)).toBe('gecikti');
    expect(chargeStatus(c('2026-12', { son_odeme: today }), today)).toBe('bekliyor');
  });
});

describe('LedgerList', () => {
  it('boş listede açıklama gösterir', async () => {
    await show([]);
    expect(await screen.findByText(tr.units.ledgerEmpty)).toBeTruthy();
  });

  it('her durumu yazıyla gösterir (renge güvenmez)', async () => {
    await show([
      ch(c('2026-12', { odenen: 150000 })),
      ch(c('2026-01')),
      pay(p({ durum: 'onay_bekliyor' })),
      pay(p({ durum: 'reddedildi', ret_nedeni: 'Hesaba ulaşmadı' })),
    ]);
    expect(await screen.findByText(tr.status.odendi)).toBeTruthy();
    expect(screen.getByText(tr.status.gecikti)).toBeTruthy();
    expect(screen.getByText(tr.status.onayBekliyor)).toBeTruthy();
    expect(screen.getByText(tr.status.reddedildi)).toBeTruthy();
    expect(screen.getByText(/Hesaba ulaşmadı/)).toBeTruthy();
  });

  it('kısmi ödenen borçta kalanı yazar', async () => {
    await show([ch(c('2026-01', { odenen: 50000 }))]);
    expect(await screen.findByText(new RegExp(tr.history.remaining('1.000,00 ₺')))).toBeTruthy();
  });

  it('varsayılan olarak yalnız onaylanan ödemeye dokunulur', async () => {
    const onPress = jest.fn();
    await show(
      [pay(p({ id: 'ok', yontem: 'nakit' })), pay(p({ id: 'bek', durum: 'onay_bekliyor' }))],
      {
        onPaymentPress: onPress,
      },
    );
    await fireEvent.press(await screen.findByText(`Ödeme · ${tr.units.paymentMethod.havale}`));
    expect(onPress).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText(`Ödeme · ${tr.units.paymentMethod.nakit}`));
    expect(onPress).toHaveBeenCalledWith(expect.objectContaining({ id: 'ok' }));
  });
});
