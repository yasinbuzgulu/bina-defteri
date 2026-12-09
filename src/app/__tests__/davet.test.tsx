import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import InviteLanding from '@/app/davet/[kod]';
import Gate from '@/app/index';
import CompleteProfile from '@/app/profil-tamamla';
import { tr } from '@/i18n/tr';
import { USER } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = {
  index: Gate,
  'profil-tamamla': CompleteProfile,
  'davet/[kod]': InviteLanding,
  giris: () => null,
  baslangic: () => null,
};

const preview = () => ({
  kod: 'ABCD2345',
  apartman: 'Lale Apartmanı',
  daire: '3',
  ad: 'Esra',
  soyad: 'Büzgülü',
  tip: 'kiraci',
  durum: 'gecerli',
});

describe('Davet bağlantısı ve profil (DV-02)', () => {
  it('profili tamam olan kullanıcıya davet bağlantısı ad-soyad sormaz', async () => {
    const { router } = await renderScreen('/davet/ABCD2345', routes, {
      db: {
        profiles: [
          { id: USER.id, ad: 'Esra', soyad: 'Büzgülü', kvkk_onay_at: '2026-12-01T00:00:00Z' },
        ],
        memberships: [],
      },
      rpc: { preview_invite: preview },
    });
    expect(await screen.findByText(tr.invite.join)).toBeTruthy();
    expect(router).toHavePathname('/davet/ABCD2345');
  });

  it('davetle gelen yeni kullanıcı ad-soyadı bir kez girer, sonra davete döner', async () => {
    const { router } = await renderScreen('/davet/ABCD2345', routes, {
      db: { profiles: [{ id: USER.id, ad: '', soyad: '', kvkk_onay_at: null }], memberships: [] },
      rpc: { preview_invite: preview },
    });
    await waitFor(() => expect(router).toHavePathname('/profil-tamamla'));
    fireEvent.changeText(screen.getByLabelText(tr.auth.firstName), 'Esra');
    fireEvent.changeText(screen.getByLabelText(tr.auth.lastName), 'Büzgülü');
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(screen.getByTestId('finish'));
    expect(await screen.findByText(tr.invite.join)).toBeTruthy();
    expect(router).toHavePathname('/davet/ABCD2345');
  });
});
