import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import CreateInvite from '@/app/davet-olustur';
import { tr } from '@/i18n/tr';
import { managerDb, occupancy } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { 'davet-olustur': CreateInvite, index: () => null };

const withTenant = () => ({
  ...managerDb(),
  occupancies: [occupancy({ id: 'occ-eski', user_id: 'sakin-2', ad: 'Ali', soyad: 'Demir' })],
});

describe('Davet oluşturma: yeni sakin kimin yerine', () => {
  it('dairede oturan varsa varsayılan olarak kimsenin yerine geçmez', async () => {
    const { backend } = await renderScreen('/davet-olustur?unit=unit-1', routes, {
      db: withTenant(),
      rpc: { create_invite: () => 'ABCD2345' },
    });
    expect(await screen.findByText(tr.invite.replaceLabel)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(tr.invite.firstName), 'Zeynep');
    await fireEvent.press(screen.getByTestId('create-invite'));
    await waitFor(() => expect(backend.rpcCalls('create_invite')).toHaveLength(1));
    expect(backend.rpcCalls('create_invite')[0].p_yerine).toBeUndefined();
  });

  it('eski kiracı seçilince davet onun yerine oluşturulur', async () => {
    const { backend } = await renderScreen('/davet-olustur?unit=unit-1', routes, {
      db: withTenant(),
      rpc: { create_invite: () => 'ABCD2345' },
    });
    await fireEvent.press(await screen.findByText(tr.invite.replaces('Ali Demir')));
    expect(screen.getByText(tr.invite.replaceHint('Ali Demir'))).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(tr.invite.firstName), 'Zeynep');
    await fireEvent.press(screen.getByTestId('create-invite'));
    await waitFor(() =>
      expect(backend.rpcCalls('create_invite')[0]).toMatchObject({
        p_unit: 'unit-1',
        p_ad: 'Zeynep',
        p_yerine: 'occ-eski',
      }),
    );
  });

  it('daire boşsa kimin yerine sorusu çıkmaz', async () => {
    await renderScreen('/davet-olustur?unit=unit-1', routes, { db: managerDb() });
    expect(await screen.findByLabelText(tr.invite.firstName)).toBeTruthy();
    expect(screen.queryByText(tr.invite.replaceLabel)).toBeNull();
  });
});
