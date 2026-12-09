import { notifyManager } from '@tanstack/react-query';
import { act } from 'expo-router/testing-library';

// Telefonda react-query bildirimleri setTimeout ile gelir: istek biter, ekranlar yeni veriyi bir süre sonra görür.
export async function withLateQueryNotifications(run: () => Promise<void>) {
  const late: (() => void)[] = [];
  notifyManager.setScheduler((cb) => late.push(cb));
  try {
    await run();
    await act(async () => {
      await new Promise((r) => setImmediate(r));
    });
  } finally {
    notifyManager.setScheduler((cb) => Promise.resolve().then(cb));
  }
  await act(async () => {
    late.splice(0).forEach((cb) => cb());
  });
}
