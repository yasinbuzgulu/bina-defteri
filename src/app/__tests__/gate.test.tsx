import { render } from '@testing-library/react-native';

import Gate from '@/app/index';

const mockReplace = jest.fn();
let mockAuth: Record<string, unknown> = {};

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  // Gerçek useFocusEffect gibi: odaktaki ekranda geri çağrı değiştikçe yeniden çalışır.
  return {
    router: { replace: (h: unknown) => mockReplace(h) },
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});
jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: () => mockAuth }));
jest.mock('@/features/building/BuildingProvider', () => ({
  useBuilding: () => ({ memberships: [], isLoading: false, isManager: false, refetch: jest.fn() }),
}));
jest.mock('@/features/invites/pending', () => ({
  pendingInvite: { get: () => Promise.resolve(null) },
}));

it('giriş kapısı aynı yere bir kez yönlendirir, yeniden çizilse de', async () => {
  mockAuth = { session: { user: { id: 'u' } }, profile: { ad: '' }, profileComplete: false };
  const view = await render(<Gate />);
  mockAuth = { ...mockAuth, session: { user: { id: 'u' } } };
  await view.rerender(<Gate />);
  await view.rerender(<Gate />);
  expect(mockReplace.mock.calls.filter(([h]) => h === '/profil-tamamla')).toHaveLength(1);
});
