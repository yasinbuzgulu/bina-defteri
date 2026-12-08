import { router, Stack } from 'expo-router';

import { tr } from '@/i18n/tr';

import { Button } from './Button';

/** Modal ekranlarda sol üstte "Vazgeç". */
export function ModalCancel({ title, onPress }: { title?: string; onPress?: () => void }) {
  return (
    <Stack.Screen
      options={{
        ...(title ? { title } : {}),
        headerLeft: () => (
          <Button
            title={tr.common.cancel}
            variant="plain"
            size="small"
            onPress={onPress ?? (() => router.back())}
          />
        ),
      }}
    />
  );
}
