import { router, Stack } from 'expo-router';

import { tr } from '@/i18n/tr';

import { Button } from './Button';

/** Modal ekranlarda sol üstte "Vazgeç". */
export function ModalCancel({ title }: { title?: string }) {
  return (
    <Stack.Screen
      options={{
        ...(title ? { title } : {}),
        headerLeft: () => (
          <Button
            title={tr.common.cancel}
            variant="plain"
            size="small"
            onPress={() => router.back()}
          />
        ),
      }}
    />
  );
}
