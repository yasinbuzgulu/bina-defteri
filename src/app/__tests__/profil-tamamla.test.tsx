import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Gate from '@/app/index';
import CompleteProfile from '@/app/profil-tamamla';
import { tr } from '@/i18n/tr';
import { USER } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = {
  index: Gate,
  'profil-tamamla': CompleteProfile,
  giris: () => null,
  baslangic: () => null,
};

describe('Profil tamamlama (GR-01)', () => {
  it('sade onayla bir kez doldurulur, kaydedince bir daha açılmaz', async () => {
    const { router } = await renderScreen('/', routes, {
      db: { profiles: [{ id: USER.id, ad: '', soyad: '', kvkk_onay_at: null }], memberships: [] },
    });
    await waitFor(() => expect(router).toHavePathname('/profil-tamamla'));
    expect(screen.getByText(tr.auth.consent)).toBeTruthy();
    expect(tr.auth.consent).not.toMatch(/Frankfurt|yurt dışı/i);
    expect(screen.getByRole('link', { name: tr.auth.consentLink })).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText(tr.auth.firstName), 'Esra');
    fireEvent.changeText(screen.getByLabelText(tr.auth.lastName), 'Büzgülü');
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(screen.getByTestId('finish'));
    await waitFor(() => expect(router).toHavePathname('/baslangic'));
  });
});
