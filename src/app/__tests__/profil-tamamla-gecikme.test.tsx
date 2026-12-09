import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Gate from '@/app/index';
import CompleteProfile from '@/app/profil-tamamla';
import { tr } from '@/i18n/tr';
import { USER } from '@/test/factories';
import { withLateQueryNotifications } from '@/test/lateNotify';
import { renderScreen } from '@/test/render';

const routes = {
  index: Gate,
  'profil-tamamla': CompleteProfile,
  giris: () => null,
  baslangic: () => null,
};

describe('Profil tamamlama, telefondaki zamanlama (GR-01)', () => {
  it('kaydettikten sonra profil bilgisi ekrana geç ulaşsa da form ikinci kez açılmaz', async () => {
    const { router } = await renderScreen('/', routes, {
      db: { profiles: [{ id: USER.id, ad: '', soyad: '', kvkk_onay_at: null }], memberships: [] },
    });
    await waitFor(() => expect(router).toHavePathname('/profil-tamamla'));
    fireEvent.changeText(screen.getByLabelText(tr.auth.firstName), 'Esra');
    fireEvent.changeText(screen.getByLabelText(tr.auth.lastName), 'Büzgülü');
    await fireEvent.press(screen.getByRole('checkbox'));
    await withLateQueryNotifications(() => fireEvent.press(screen.getByTestId('finish')));
    await waitFor(() => expect(router).toHavePathname('/baslangic'));
    expect(screen.queryByTestId('finish')).toBeNull();
  });
});
