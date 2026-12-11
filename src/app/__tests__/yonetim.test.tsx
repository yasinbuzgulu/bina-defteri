import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Team from '@/app/yonetim';
import { tr } from '@/i18n/tr';
import { captureDialogs } from '@/test/dialogs';
import { managerDb, membership, occupancy } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { yonetim: Team, index: () => null };

const person = (id: string, ad: string, soyad: string) => ({
  id,
  ad,
  soyad,
  telefon: null,
  kvkk_onay_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
  push_token: null,
});

const db = (myRole = 'yonetici') => {
  const base = managerDb();
  return {
    ...base,
    profiles: [
      ...base.profiles,
      person('sakin-2', 'Ali', 'Demir'),
      person('yard-3', 'Zeynep', 'Ak'),
      person('mgr-0', 'Can', 'Bey'),
    ],
    memberships: [
      membership({ rol: myRole }),
      membership({ user_id: 'sakin-2', rol: 'sakin' }),
      membership({ user_id: 'yard-3', rol: 'yardimci' }),
      ...(myRole === 'yonetici' ? [] : [membership({ user_id: 'mgr-0', rol: 'yonetici' })]),
    ],
    occupancies: [occupancy({ id: 'occ-2', user_id: 'sakin-2', ad: 'Ali', soyad: 'Demir' })],
  };
};

describe('Yönetim ekibi', () => {
  it('üyeleri rolleri ve daireleriyle listeler', async () => {
    await renderScreen('/yonetim', routes, { db: db() });
    expect(await screen.findByText('Ali Demir')).toBeTruthy();
    expect(screen.getByText(`${tr.role.sakin} · ${tr.common.unit} 3`)).toBeTruthy();
    expect(screen.getByText('Zeynep Ak')).toBeTruthy();
    expect(screen.getByText(tr.role.yardimci)).toBeTruthy();
  });

  it('yönetici sakini yardımcı yönetici yapar', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetim', routes, {
      db: db(),
      rpc: { set_member_role: () => null },
    });
    await fireEvent.press(await screen.findByText('Ali Demir'));
    await dialogs.chooseSheet(tr.team.makeHelper);
    await waitFor(() =>
      expect(backend.rpcCalls('set_member_role')).toEqual([
        { p_building: 'bld-1', p_user: 'sakin-2', p_rol: 'yardimci' },
      ]),
    );
  });

  it('yardımcılıktan alma onay ister', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetim', routes, {
      db: db(),
      rpc: { set_member_role: () => null },
    });
    await fireEvent.press(await screen.findByText('Zeynep Ak'));
    await dialogs.chooseSheet(tr.team.removeHelper);
    expect(backend.rpcCalls('set_member_role')).toEqual([]);
    await dialogs.pressAlert(tr.team.removeHelper);
    await waitFor(() =>
      expect(backend.rpcCalls('set_member_role')).toEqual([
        { p_building: 'bld-1', p_user: 'yard-3', p_rol: 'sakin' },
      ]),
    );
  });

  it('yöneticilik onayla devredilir', async () => {
    const dialogs = captureDialogs();
    const { backend } = await renderScreen('/yonetim', routes, {
      db: db(),
      rpc: { transfer_management: () => null },
    });
    await fireEvent.press(await screen.findByText('Ali Demir'));
    await dialogs.chooseSheet(tr.team.transfer);
    expect(backend.rpcCalls('transfer_management')).toEqual([]);
    await dialogs.pressAlert(tr.team.transfer);
    await waitFor(() =>
      expect(backend.rpcCalls('transfer_management')).toEqual([
        { p_building: 'bld-1', p_user: 'sakin-2' },
      ]),
    );
  });

  it('yardımcı yönetici rolleri değiştiremez', async () => {
    const dialogs = captureDialogs();
    await renderScreen('/yonetim', routes, { db: db('yardimci') });
    await fireEvent.press(await screen.findByText('Ali Demir'));
    expect(dialogs.sheet).not.toHaveBeenCalled();
    expect(screen.getByText(tr.team.ownerOnly)).toBeTruthy();
  });
});
