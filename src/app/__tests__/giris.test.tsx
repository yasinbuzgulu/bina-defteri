import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import SignIn from '@/app/giris';
import { RECENT_EMAILS_KEY } from '@/features/auth/recentEmails';
import { tr } from '@/i18n/tr';
import { supabase } from '@/lib/supabase';
import { renderScreen } from '@/test/render';

const routes = { giris: SignIn, kod: () => null, index: () => null };

describe('Giriş (GR-01, TF-03)', () => {
  it('daha önce girilen hesaplar tek dokunuşla kod ister', async () => {
    const { backend, router } = await renderScreen('/giris', routes, {
      user: null,
      storage: { [RECENT_EMAILS_KEY]: JSON.stringify(['esra@ornek.test', 'yasin@ornek.test']) },
    });
    expect(await screen.findByText(tr.auth.recentTitle.toLocaleUpperCase('tr-TR'))).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: tr.auth.continueAs('esra@ornek.test') }),
    );
    await waitFor(() => expect(router).toHavePathname('/kod'));
    expect(backend.calls.find((c) => c.path === '/auth/v1/otp')?.body).toMatchObject({
      email: 'esra@ornek.test',
    });
  });

  it('kayıtlı hesap yoksa liste görünmez', async () => {
    await renderScreen('/giris', routes, { user: null });
    expect(await screen.findByText(tr.auth.sendCode)).toBeTruthy();
    expect(screen.queryByText(tr.auth.recentTitle.toLocaleUpperCase('tr-TR'))).toBeNull();
  });

  it('kayıtlı hesap kaydırılıp listeden kaldırılabilir', async () => {
    await renderScreen('/giris', routes, {
      user: null,
      storage: { [RECENT_EMAILS_KEY]: JSON.stringify(['esra@ornek.test', 'yasin@ornek.test']) },
    });
    await fireEvent.press(
      await screen.findByRole('button', { name: tr.auth.removeRecent('esra@ornek.test') }),
    );
    await waitFor(() => expect(screen.queryByText('esra@ornek.test')).toBeNull());
    expect(screen.getByText('yasin@ornek.test')).toBeTruthy();
    expect(JSON.parse((await AsyncStorage.getItem(RECENT_EMAILS_KEY))!)).toEqual([
      'yasin@ornek.test',
    ]);
  });

  it('kod az önce gönderildiyse hata vermez, kod ekranına geçer', async () => {
    const { router } = await renderScreen('/giris', routes, { user: null });
    const spy = jest.spyOn(supabase.auth, 'signInWithOtp').mockResolvedValue({
      data: { user: null, session: null },
      error: Object.assign(
        new Error('For security purposes, you can only request this after 46 seconds.'),
        { status: 429, code: 'over_email_send_rate_limit' },
      ),
    } as never);
    try {
      fireEvent.changeText(await screen.findByTestId('email'), 'esra@ornek.test');
      await fireEvent.press(screen.getByRole('button', { name: tr.auth.sendCode }));
      await waitFor(() => expect(router).toHavePathname('/kod'));
    } finally {
      spy.mockRestore();
    }
  });
});
