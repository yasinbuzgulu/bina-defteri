import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

import { useLiveAnnouncements } from '../live';

type Handler = { filter: Record<string, string>; cb: () => void };

describe('Duyurular canlı (DY-02)', () => {
  it('yeni duyuru ya da okunma gelince duyuru verisi yenilenir, ekrandan çıkınca dinleme kapanır', async () => {
    const handlers: Handler[] = [];
    type Channel = { on: jest.Mock; subscribe: jest.Mock };
    const channel: Channel = {
      on: jest.fn((_type: string, filter: Record<string, string>, cb: () => void): Channel => {
        handlers.push({ filter, cb });
        return channel;
      }),
      subscribe: jest.fn((): Channel => channel),
    };
    jest.spyOn(supabase, 'channel').mockReturnValue(channel as never);
    const remove = jest.spyOn(supabase, 'removeChannel').mockResolvedValue('ok');
    const qc = new QueryClient();
    const invalidate = jest.spyOn(qc, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { unmount } = await renderHook(() => useLiveAnnouncements('b1'), { wrapper });

    expect(handlers.map((h) => h.filter.table).sort()).toEqual([
      'announcement_reads',
      'announcements',
    ]);
    expect(handlers.find((h) => h.filter.table === 'announcements')?.filter.filter).toBe(
      'building_id=eq.b1',
    );
    for (const h of handlers) {
      invalidate.mockClear();
      h.cb();
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['announcements', 'b1'] });
    }
    await unmount();
    expect(remove).toHaveBeenCalledWith(channel);
  });
});
