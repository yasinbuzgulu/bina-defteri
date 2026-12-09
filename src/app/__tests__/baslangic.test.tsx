import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Start from '@/app/baslangic';
import Gate from '@/app/index';
import { tr } from '@/i18n/tr';
import { USER } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { index: Gate, baslangic: Start, giris: () => null };

describe('Başlangıç ekranı (GR-01)', () => {
  it('çıkış yapınca e-posta ekranına döner', async () => {
    const { router } = await renderScreen('/baslangic', routes, {
      db: {
        profiles: [{ id: USER.id, ad: 'Esra', soyad: 'B', kvkk_onay_at: '2026-12-01T00:00:00Z' }],
        memberships: [],
      },
    });
    await fireEvent.press(await screen.findByRole('button', { name: tr.profile.signOut }));
    await waitFor(() => expect(router).toHavePathname('/giris'));
  });
});
