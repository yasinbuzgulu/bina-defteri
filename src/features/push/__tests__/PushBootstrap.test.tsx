import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { PushBootstrap } from '../PushBootstrap';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('../push', () => ({
  configureNotificationHandler: jest.fn(),
  registerPushToken: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: () => ({ userId: 'u1' }) }));
let mockRol = 'sakin';
jest.mock('@/features/building/BuildingProvider', () => ({
  useBuilding: () => ({
    memberships: [{ building_id: 'b1', rol: mockRol }],
    setActive: jest.fn(),
  }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('Duyuru bildirimi (DY-02)', () => {
  it('uygulama açıkken gelen duyuru bildirimi listeyi yeniler', async () => {
    const qc = new QueryClient();
    const invalidate = jest.spyOn(qc, 'invalidateQueries');
    await render(
      <QueryClientProvider client={qc}>
        <PushBootstrap />
      </QueryClientProvider>,
    );
    const listener = jest
      .mocked(Notifications.addNotificationReceivedListener)
      .mock.calls.at(-1)?.[0];
    expect(listener).toBeDefined();
    listener!({
      request: { content: { data: { tur: 'duyuru', building_id: 'b1' } } },
    } as never);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['announcements', 'b1'] });
  });

  it('bildirime dokununca liste yenilenip duyurular açılır', async () => {
    const qc = new QueryClient();
    const invalidate = jest.spyOn(qc, 'invalidateQueries');
    await render(
      <QueryClientProvider client={qc}>
        <PushBootstrap />
      </QueryClientProvider>,
    );
    const onResponse = jest
      .mocked(Notifications.addNotificationResponseReceivedListener)
      .mock.calls.at(-1)?.[0];
    onResponse!({
      notification: { request: { content: { data: { tur: 'duyuru', building_id: 'b1' } } } },
    } as never);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['announcements', 'b1'] });
  });

  it('ödeme kararı bildirimine dokunan sakinin geçmişi yenilenip açılır', async () => {
    mockRol = 'sakin';
    const qc = new QueryClient();
    const invalidate = jest.spyOn(qc, 'invalidateQueries');
    await render(
      <QueryClientProvider client={qc}>
        <PushBootstrap />
      </QueryClientProvider>,
    );
    const onResponse = jest
      .mocked(Notifications.addNotificationResponseReceivedListener)
      .mock.calls.at(-1)?.[0];
    onResponse!({
      notification: {
        request: { content: { data: { tur: 'odeme', building_id: 'b1', payment_id: 'p1' } } },
      },
    } as never);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['dashboard', 'b1'] });
    expect(router.push).toHaveBeenLastCalledWith('/sakin/gecmis');
  });

  it('"Ödedim" bildirimine dokunan yöneticiye dekont ve onay ekranı açılır', async () => {
    mockRol = 'yardimci';
    const qc = new QueryClient();
    await render(
      <QueryClientProvider client={qc}>
        <PushBootstrap />
      </QueryClientProvider>,
    );
    const onResponse = jest
      .mocked(Notifications.addNotificationResponseReceivedListener)
      .mock.calls.at(-1)?.[0];
    onResponse!({
      notification: {
        request: { content: { data: { tur: 'odeme', building_id: 'b1', payment_id: 'p1' } } },
      },
    } as never);
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/dekont-incele',
      params: { id: 'p1' },
    });
  });
});
