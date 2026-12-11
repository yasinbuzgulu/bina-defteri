import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import ResidentHome from '@/app/sakin/ana';
import ManagerHome from '@/app/yonetici/ana';
import { tr } from '@/i18n/tr';
import type { Db } from '@/test/fakeBackend';
import { building, managerDb, residentDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { 'yonetici/ana': ManagerHome, 'sakin/ana': ResidentHome, index: () => null };
const rpc = { cash_summary: () => null, mark_tour_seen: () => null };

const withSeen = (db: Db, seen: string[]): Db => ({
  ...db,
  profiles: (db.profiles ?? []).map((p) => ({ ...p, gorulen_turlar: seen })),
});

async function walkTour(steps: readonly { title: string }[]) {
  for (const [i, s] of steps.entries()) {
    expect(await screen.findByText(s.title)).toBeTruthy();
    await fireEvent.press(screen.getByText(i === steps.length - 1 ? tr.tour.finish : tr.tour.next));
  }
}

describe('Tanıtım turu', () => {
  it('yönetim turunu ilk girişte gösterir, bitince hesaba görüldü yazar', async () => {
    const { backend } = await renderScreen('/yonetici/ana', routes, {
      db: withSeen(managerDb(), []),
      rpc,
    });
    expect(await screen.findByText(tr.tour.step(1, tr.tour.manager.length))).toBeTruthy();
    await walkTour(tr.tour.manager);
    await waitFor(() => expect(backend.rpcCalls('mark_tour_seen')).toEqual([{ p_tur: 'yonetim' }]));
    expect(screen.queryByText(tr.tour.manager[0].title)).toBeNull();
  });

  it('sakin turunu görmüş biri yönetici olunca yönetim turunu görür', async () => {
    await renderScreen('/yonetici/ana', routes, { db: withSeen(managerDb(), ['sakin']), rpc });
    expect(await screen.findByText(tr.tour.manager[0].title)).toBeTruthy();
  });

  it('turu geçmek de görüldü sayılır', async () => {
    const { backend } = await renderScreen('/yonetici/ana', routes, {
      db: withSeen(managerDb(), []),
      rpc,
    });
    await fireEvent.press(await screen.findByText(tr.tour.skip));
    await waitFor(() => expect(backend.rpcCalls('mark_tour_seen')).toEqual([{ p_tur: 'yonetim' }]));
    expect(screen.queryByText(tr.tour.manager[0].title)).toBeNull();
  });

  it('daha önce görülen tur tekrar çıkmaz', async () => {
    await renderScreen('/yonetici/ana', routes, { db: withSeen(managerDb(), ['yonetim']), rpc });
    expect(await screen.findByText(tr.home.recordPayment)).toBeTruthy();
    expect(screen.queryByText(tr.tour.manager[0].title)).toBeNull();
  });

  it('sakin ilk girişte sakin turunu görür', async () => {
    const { backend } = await renderScreen('/sakin/ana', routes, {
      db: withSeen(residentDb(), []),
      rpc,
    });
    await walkTour(tr.tour.resident);
    await waitFor(() => expect(backend.rpcCalls('mark_tour_seen')).toEqual([{ p_tur: 'sakin' }]));
  });

  it('demo hesapta görüldü bilgisi sunucuya yazılmaz (inceleme ekibi de turu görsün)', async () => {
    const { backend } = await renderScreen('/yonetici/ana', routes, {
      db: withSeen(managerDb({ building: building({ is_demo: true }) }), []),
      rpc,
    });
    await fireEvent.press(await screen.findByText(tr.tour.skip));
    await waitFor(() => expect(screen.queryByText(tr.tour.manager[0].title)).toBeNull());
    expect(backend.rpcCalls('mark_tour_seen')).toEqual([]);
  });

  it('profilden turu tekrar izlemek mümkün; görüldü bilgisi tekrar yazılmaz', async () => {
    const { backend } = await renderScreen('/yonetici/ana?tur=1', routes, {
      db: withSeen(managerDb(), ['yonetim']),
      rpc,
    });
    await fireEvent.press(await screen.findByText(tr.tour.skip));
    await waitFor(() => expect(screen.queryByText(tr.tour.manager[0].title)).toBeNull());
    expect(backend.rpcCalls('mark_tour_seen')).toEqual([]);
  });
});
