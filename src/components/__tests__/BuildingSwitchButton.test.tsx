import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import Buildings from '@/app/apartmanlar';
import { BuildingSwitchButton } from '@/components';
import { tr } from '@/i18n/tr';
import { building, managerDb, membership } from '@/test/factories';
import { renderScreen } from '@/test/render';

const Home = () => <BuildingSwitchButton />;
const routes = { index: Home, apartmanlar: Buildings };

describe('Apartman ve rol geçişi (AP-04, TF-04)', () => {
  it('tek apartmanda da görünür; listeden başka apartman eklenir ya da davetle katılınır', async () => {
    const { router } = await renderScreen('/', routes, { db: managerDb() });
    await fireEvent.press(await screen.findByLabelText(tr.building.switcherTitle));
    await waitFor(() => expect(router).toHavePathname('/apartmanlar'));
    expect(await screen.findByText(tr.building.addAnother)).toBeTruthy();
    expect(screen.getByText(tr.profile.joinWithCode)).toBeTruthy();
  });

  it('bir apartmanda yönetici, diğerinde sakin: ikisi rolüyle listelenir', async () => {
    const db = managerDb();
    db.buildings.push(building({ id: 'bld-2', ad: 'Gül Sitesi' }));
    db.memberships.push(membership({ id: 'mem-2', building_id: 'bld-2', rol: 'sakin' }));
    await renderScreen('/apartmanlar', routes, { db });
    expect(await screen.findByText('Gül Sitesi')).toBeTruthy();
    expect(screen.getByText(tr.role.sakin)).toBeTruthy();
    expect(screen.getByText(tr.role.yonetici)).toBeTruthy();
  });
});
