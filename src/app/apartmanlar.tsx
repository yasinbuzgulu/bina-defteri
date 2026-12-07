import { router } from 'expo-router';
import { Check, KeyRound, Plus } from 'lucide-react-native';

import { BuildingAvatar, Icon, ListRow, ListSection, ModalCancel, Screen } from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';

/** AP-04: apartman seçici. */
export default function Buildings() {
  const { memberships, active, setActive } = useBuilding();
  const choose = (id: string) => {
    setActive(id);
    router.dismissAll();
    router.replace('/');
  };
  return (
    <Screen>
      <ModalCancel />
      <ListSection>
        {(memberships ?? []).map((m) => (
          <ListRow
            key={m.id}
            left={<BuildingAvatar name={m.building.ad} uri={m.building.logo_url} />}
            title={m.building.ad}
            subtitle={tr.role[m.rol]}
            right={
              m.id === active?.id ? <Icon icon={Check} size={20} color="primary" /> : undefined
            }
            chevron={false}
            onPress={() => choose(m.building_id)}
            accessibilityLabel={`${m.building.ad}, ${tr.role[m.rol]}${m.id === active?.id ? ', seçili' : ''}`}
          />
        ))}
      </ListSection>
      <ListSection>
        <ListRow
          icon={Plus}
          title={tr.building.addAnother}
          titleColor="link"
          chevron={false}
          onPress={() => router.push('/apartman-yeni')}
        />
        <ListRow
          icon={KeyRound}
          title={tr.profile.joinWithCode}
          titleColor="link"
          chevron={false}
          onPress={() => router.push('/davet-kodu')}
        />
      </ListSection>
    </Screen>
  );
}
