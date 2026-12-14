import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import AddOfflineResident from '@/app/sakin-ekle';
import UnitDetail from '@/app/yonetici/daireler/[id]';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { managerDb, occupancy } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = {
  'sakin-ekle': AddOfflineResident,
  'yonetici/daireler/[id]': UnitDetail,
  index: () => null,
};

describe('Uygulamasız sakin', () => {
  it('telefon numarasıyla eklenebilir', async () => {
    const { backend } = await renderScreen('/sakin-ekle?unit=unit-1', routes, {
      db: managerDb(),
      rpc: { add_resident: () => 'occ-yeni' },
    });
    await fireEvent.changeText(await screen.findByLabelText(tr.invite.firstName), 'Hasan');
    await fireEvent.changeText(screen.getByLabelText(tr.auth.phone), '0555 111 22 33');
    await fireEvent.press(screen.getByText(tr.offline.add));
    await waitFor(() =>
      expect(backend.rpcCalls('add_resident')[0]).toMatchObject({
        p_ad: 'Hasan',
        p_telefon: '0555 111 22 33',
      }),
    );
  });

  it('telefonsuz da eklenebilir', async () => {
    const { backend } = await renderScreen('/sakin-ekle?unit=unit-1', routes, {
      db: managerDb(),
      rpc: { add_resident: () => 'occ-yeni' },
    });
    await fireEvent.changeText(await screen.findByLabelText(tr.invite.firstName), 'Hasan');
    await fireEvent.press(screen.getByText(tr.offline.add));
    await waitFor(() => expect(backend.rpcCalls('add_resident')).toHaveLength(1));
    expect(backend.rpcCalls('add_resident')[0].p_telefon).toBeUndefined();
  });

  it('daire sayfasında numara görünür ve aranabilir', async () => {
    const dialogs = captureDialogs();
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderScreen('/yonetici/daireler/unit-1', routes, {
      db: {
        ...managerDb(),
        occupancies: [
          occupancy({
            id: 'occ-9',
            user_id: null,
            ad: 'Hasan',
            soyad: 'Ak',
            telefon: '05551112233',
          }),
        ],
      },
    });
    await fireEvent.press(await screen.findByText(/05551112233/));
    await dialogs.chooseSheet(tr.offline.call);
    expect(open).toHaveBeenCalledWith('tel:05551112233');
  });
});
