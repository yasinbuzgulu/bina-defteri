import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { enablePush } from '../push';

jest.mock('expo-device', () => ({ isDevice: true }));

describe('Bildirim izni', () => {
  beforeEach(() => jest.clearAllMocks());

  it("Android'de izin istemeden önce bildirim kanalı açılır", async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await enablePush();
    const channel = jest.mocked(Notifications.setNotificationChannelAsync);
    expect(channel).toHaveBeenCalledWith(
      'default',
      expect.objectContaining({ name: 'Bildirimler' }),
    );
    expect(channel.mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(Notifications.requestPermissionsAsync).mock.invocationCallOrder[0],
    );
  });

  it("iOS'ta kanal gerekmez", async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await enablePush();
    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
  });
});
