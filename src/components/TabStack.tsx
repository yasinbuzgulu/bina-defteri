import { Stack } from 'expo-router';

import { stackScreenOptions } from '@/theme/navigation';
import { useTheme } from '@/theme';

/** Her sekmenin kendi gezinme yığını; kök ekranda büyük başlık. */
export function TabStack({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <Stack screenOptions={stackScreenOptions(theme)}>
      <Stack.Screen name="index" options={{ title, headerLargeTitle: true }} />
    </Stack>
  );
}
