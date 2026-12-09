import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import InviteLanding from '@/app/davet/[kod]';
import Gate from '@/app/index';
import { tr } from '@/i18n/tr';
import { USER } from '@/test/factories';
import { withLateQueryNotifications } from '@/test/lateNotify';
import { renderScreen } from '@/test/render';

const routes = {
  index: Gate,
  'davet/[kod]': InviteLanding,
  giris: () => null,
  baslangic: () => null,
  'sakin/ana': () => null,
  'yonetici/ana': () => null,
};

describe('Davetle katılma, telefondaki zamanlama (DV-02)', () => {
  it('katıldıktan sonra yeni apartman ekrana geç ulaşsa da başlangıç ekranına düşmez', async () => {
    const { router } = await renderScreen('/davet/ABCD2345', routes, {
      db: {
        profiles: [
          { id: USER.id, ad: 'Esra', soyad: 'Büzgülü', kvkk_onay_at: '2026-12-01T00:00:00Z' },
        ],
        buildings: [{ id: 'b1', ad: 'Lale Apartmanı' }],
        memberships: [],
      },
      rpc: {
        preview_invite: () => ({
          kod: 'ABCD2345',
          apartman: 'Lale Apartmanı',
          daire: '3',
          ad: 'Esra',
          soyad: 'Büzgülü',
          tip: 'kiraci',
          durum: 'gecerli',
        }),
        accept_invite: (_args, db) => {
          db.memberships.push({
            id: 'm1',
            user_id: USER.id,
            building_id: 'b1',
            rol: 'sakin',
            aktif: true,
            created_at: '2026-12-09T00:00:00Z',
          });
          return { building_id: 'b1', unit_id: 'u1', occupancy_id: 'o1' };
        },
      },
    });
    const join = await screen.findByText(tr.invite.join);
    await withLateQueryNotifications(() => fireEvent.press(join));
    await waitFor(() => expect(router).toHavePathname('/sakin/ana'));
  });
});
