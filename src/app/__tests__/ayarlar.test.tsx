import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Settings from '@/app/ayarlar';
import { tr } from '@/i18n/tr';
import { managerDb } from '@/test/factories';
import { renderScreen } from '@/test/render';

const routes = { ayarlar: Settings, index: () => null };

const patches = (backend: { calls: { method: string; path: string; body: any }[] }) =>
  backend.calls.filter((c) => c.method === 'PATCH' && c.path.startsWith('/rest/v1/buildings'));

describe('Apartman ayarları (YN-05, RP-02)', () => {
  it('aylık rapor anahtarı kapatılınca kaydetmede aylik_rapor_acik=false gider', async () => {
    const { backend } = await renderScreen('/ayarlar', routes, { db: managerDb() });
    const toggle = await screen.findByLabelText(tr.settings.monthlyReport);
    expect(toggle.props.value).toBe(true);
    await fireEvent(toggle, 'valueChange', false);
    await fireEvent.press(screen.getByText(tr.common.save));
    await waitFor(() => expect(patches(backend)).toHaveLength(1));
    expect(patches(backend)[0].body).toMatchObject({ aylik_rapor_acik: false });
    expect(backend.db.buildings[0].aylik_rapor_acik).toBe(false);
  });

  it('kayıtlı değerleri anahtarlara yansıtır', async () => {
    await renderScreen('/ayarlar', routes, {
      db: managerDb({ building: { aylik_rapor_acik: false, sakin_kasa_gorur: true } }),
    });
    expect((await screen.findByLabelText(tr.settings.monthlyReport)).props.value).toBe(false);
    expect(screen.getByLabelText(tr.settings.residentsSeeLedger).props.value).toBe(true);
  });

  it('geçersiz IBAN kaydedilmez', async () => {
    const { backend } = await renderScreen('/ayarlar', routes, { db: managerDb() });
    const iban = await screen.findByDisplayValue(/^TR33/);
    await fireEvent.changeText(iban, 'TR12 3456');
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(await screen.findByText(tr.building.ibanInvalid)).toBeTruthy();
    expect(patches(backend)).toHaveLength(0);
  });

  it('boş apartman adı kaydedilmez', async () => {
    const { backend } = await renderScreen('/ayarlar', routes, { db: managerDb() });
    await fireEvent.changeText(await screen.findByDisplayValue('Lale Apartmanı'), '  ');
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(await screen.findByText(tr.building.nameRequired)).toBeTruthy();
    expect(patches(backend)).toHaveLength(0);
  });
});
