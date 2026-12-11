import { StyleSheet } from 'react-native';

import {
  AppText,
  ErrorState,
  ListRow,
  ListSection,
  PersonAvatar,
  Screen,
  Skeleton,
  useToast,
} from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useChangeRole, useMembers, type Member } from '@/features/building/api';
import { tr } from '@/i18n/tr';
import { confirm, showActions } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import { spacing } from '@/theme';

export default function Team() {
  const { building, role } = useBuilding();
  const { userId } = useAuth();
  const members = useMembers(building?.id);
  const change = useChangeRole(building?.id ?? '');
  const toast = useToast();
  const isOwner = role === 'yonetici';

  const run = (v: Parameters<typeof change.mutate>[0], done: string) =>
    change.mutate(v, {
      onSuccess: () => toast(done),
      onError: (e) => toast(errorMessage(e)),
    });

  const actions = (m: Member) => {
    const transfer = {
      label: tr.team.transfer,
      onPress: () =>
        confirm(tr.team.transferTitle, tr.team.transferBody(m.name), tr.team.transfer, () =>
          run({ userId: m.userId, transfer: true }, tr.team.transferred(m.name)),
        ),
    };
    showActions(m.name, [
      m.rol === 'sakin'
        ? {
            label: tr.team.makeHelper,
            onPress: () => run({ userId: m.userId, rol: 'yardimci' }, tr.team.helperAdded(m.name)),
          }
        : {
            label: tr.team.removeHelper,
            destructive: true,
            onPress: () =>
              confirm(
                tr.team.removeHelper,
                m.units.length ? tr.team.removeBody(m.name) : tr.team.removeLeaveBody(m.name),
                tr.team.removeHelper,
                () => run({ userId: m.userId, rol: 'sakin' }, tr.team.helperRemoved(m.name)),
              ),
          },
      transfer,
    ]);
  };

  if (members.isError) return <ErrorState onRetry={() => members.refetch()} />;

  const list = members.data;
  const row = (m: Member, i: number, all: Member[]) => (
    <ListRow
      key={m.userId}
      left={<PersonAvatar name={m.name} />}
      title={m.userId === userId ? `${m.name} (${tr.team.you})` : m.name}
      subtitle={[tr.role[m.rol], ...m.units.map((u) => `${tr.common.unit} ${u}`)].join(' · ')}
      isLast={i === all.length - 1}
      chevron={isOwner && m.userId !== userId}
      onPress={isOwner && m.userId !== userId ? () => actions(m) : undefined}
    />
  );
  const managers = list?.filter((m) => m.rol !== 'sakin') ?? [];
  const residents = list?.filter((m) => m.rol === 'sakin') ?? [];

  return (
    <Screen refreshing={members.isRefetching} onRefresh={() => members.refetch()}>
      <AppText variant="footnote" color="textSecondary" style={styles.lead}>
        {isOwner ? tr.team.intro : tr.team.ownerOnly}
      </AppText>
      {!list ? (
        <Skeleton height={180} />
      ) : (
        <>
          <ListSection
            header={tr.team.managers}
            footer={isOwner && !residents.length ? tr.team.empty : undefined}
          >
            {managers.map(row)}
          </ListSection>
          {residents.length ? (
            <ListSection
              header={tr.team.residents}
              footer={isOwner ? tr.team.residentsHint : undefined}
            >
              {residents.map(row)}
            </ListSection>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.lg },
});
