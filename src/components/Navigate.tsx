import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';

// expo-router'ın Redirect'i her çizimde yeniden yönlendiriyor; telefonda aynı ekran iki kez açılıyordu.
export function Navigate({ href }: { href: Href }) {
  const key = JSON.stringify(href);
  useFocusEffect(
    useCallback(() => {
      router.replace(JSON.parse(key));
    }, [key]),
  );
  return null;
}
