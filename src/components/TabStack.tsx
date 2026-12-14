import { Stack } from 'expo-router';
import { createContext, useContext } from 'react';

import { stackScreenOptions } from '@/theme/navigation';
import { useTheme } from '@/theme';

const TabTitleContext = createContext<string | null>(null);

export const useTabTitle = () => useContext(TabTitleContext);

// iOS 27'de sistem büyük başlığı yer ayırıp yazıyı göstermiyor; başlık sayfa içinde çizilir (Screen).
export function TabStack({ title, inlineTitle = true }: { title: string; inlineTitle?: boolean }) {
  const theme = useTheme();
  return (
    <TabTitleContext.Provider value={inlineTitle ? title : null}>
      <Stack screenOptions={stackScreenOptions(theme)}>
        <Stack.Screen name="index" options={{ title, headerTitle: '' }} />
      </Stack>
    </TabTitleContext.Provider>
  );
}
