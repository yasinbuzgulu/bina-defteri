import { Text } from 'react-native';
import { screen } from 'expo-router/testing-library';

import { Screen, TabStack } from '@/components';
import { renderScreen } from '@/test/render';

// iOS 27'de sistem büyük başlığı yer ayırıp yazıyı göstermiyordu; başlık sayfanın içinde çizilir.
describe('Sekme başlığı', () => {
  it('sekmenin ilk ekranında başlık içerikte, başlık rolüyle görünür', async () => {
    await renderScreen('/daireler', {
      'daireler/_layout': () => <TabStack title="Daireler" />,
      'daireler/index': () => (
        <Screen testID="ekran">
          <Text>içerik</Text>
        </Screen>
      ),
    });
    const heading = await screen.findByRole('header', { name: 'Daireler' });
    expect(screen.getByTestId('ekran')).toContainElement(heading);
  });

  it('ana sayfa başlıksız kalabilir (selamlama başlık görevi görür)', async () => {
    await renderScreen('/ana', {
      'ana/_layout': () => <TabStack title="Ana sayfa" inlineTitle={false} />,
      'ana/index': () => (
        <Screen testID="ekran">
          <Text>içerik</Text>
        </Screen>
      ),
    });
    await screen.findByText('içerik');
    expect(screen.queryByRole('header', { name: 'Ana sayfa' })).toBeNull();
  });
});
