import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Building2, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  EmptyState,
  ErrorState,
  HeaderIconButton,
  ListRow,
  ListSection,
  Screen,
  SegmentedControl,
  SkeletonList,
  UnitTile,
  type UnitTileTone,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import {
  activeOccupants,
  isInviteOpen,
  formatFloor,
  unitStatus,
  useUnits,
  type UnitRow,
} from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { formatMoney } from '@/lib/money';
import { radius, spacing, useTheme } from '@/theme';

type Filter = 'tumu' | 'borclu' | 'bos';

/** AP-02 / DB-01: daire listesi ve filtreler. */
export default function Units() {
  const params = useLocalSearchParams<{ filtre?: Filter }>();
  const [filter, setFilter] = useState<Filter>(params.filtre ?? 'tumu');
  const { building } = useBuilding();
  const q = useUnits(building?.id);

  const rows = useMemo(() => {
    const all = q.data ?? [];
    if (filter === 'borclu') return all.filter((u) => (u.balance?.borc ?? 0) > 0);
    if (filter === 'bos') return all.filter((u) => activeOccupants(u).length === 0);
    return all;
  }, [q.data, filter]);

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <HeaderIconButton
            icon={Plus}
            label={tr.units.addTitle}
            onPress={() => router.push('/daire-ekle')}
          />
        ),
      }}
    />
  );

  if (q.isPending) {
    return (
      <Screen>
        {header}
        <SkeletonList rows={8} />
      </Screen>
    );
  }
  if (q.error) {
    return (
      <Screen>
        {header}
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  }
  if (q.data.length === 0) {
    return (
      <Screen>
        {header}
        <EmptyState
          icon={Building2}
          title={tr.units.emptyTitle}
          body={tr.units.emptyBody}
          actionTitle={tr.units.emptyAction}
          onAction={() => router.push('/daire-ekle')}
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      {header}
      <StatusSummary units={q.data} />
      <View style={styles.filter}>
        <SegmentedControl<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'tumu', label: `${tr.units.filterAll} · ${q.data.length}` },
            { value: 'borclu', label: tr.units.filterDebt },
            { value: 'bos', label: tr.units.filterEmpty },
          ]}
        />
      </View>
      {rows.length === 0 ? (
        <AppText variant="subhead" color="textSecondary" align="center" style={styles.emptyFilter}>
          {filter === 'borclu' ? tr.units.emptyFilterDebt : tr.units.emptyFilterEmpty}
        </AppText>
      ) : (
        <ListSection>
          {rows.map((u) => (
            <UnitListRow key={u.id} unit={u} />
          ))}
        </ListSection>
      )}
    </Screen>
  );
}

function toneOf(status: ReturnType<typeof unitStatus>): UnitTileTone {
  if (status === 'odendi' || status === 'alacakli') return 'success';
  if (status === 'gecikti') return 'danger';
  if (status === 'bekliyor') return 'warning';
  return 'neutral';
}

/** Üstte dört küçük sayaç: ödedi / bekliyor / gecikti / boş. */
function StatusSummary({ units }: { units: UnitRow[] }) {
  const { colors } = useTheme();
  const counts = { success: 0, warning: 0, danger: 0, neutral: 0 };
  for (const u of units) counts[toneOf(unitStatus(u))]++;
  const items = [
    {
      key: 'success',
      label: tr.status.odendi,
      n: counts.success,
      fg: 'success',
      bg: colors.successSoft,
    },
    {
      key: 'warning',
      label: tr.status.bekliyor,
      n: counts.warning,
      fg: 'warning',
      bg: colors.warningSoft,
    },
    {
      key: 'danger',
      label: tr.status.gecikti,
      n: counts.danger,
      fg: 'danger',
      bg: colors.dangerSoft,
    },
    {
      key: 'neutral',
      label: tr.status.bos,
      n: counts.neutral,
      fg: 'textSecondary',
      bg: colors.surfaceMuted,
    },
  ] as const;
  return (
    <View style={styles.summary}>
      {items.map((it) => (
        <View
          key={it.key}
          style={[styles.summaryItem, { backgroundColor: it.bg }]}
          accessible
          accessibilityLabel={`${it.label}: ${it.n}`}
        >
          <AppText variant="title2" color={it.fg} tabular>
            {it.n}
          </AppText>
          <AppText variant="caption" color={it.fg} weight="600" numberOfLines={1}>
            {it.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function UnitListRow({ unit, isLast }: { unit: UnitRow; isLast?: boolean }) {
  const occ = activeOccupants(unit);
  const status = unitStatus(unit);
  const openInvite = unit.invites.find((i) => isInviteOpen(i));
  const names = occ.map((o) => `${o.ad} ${o.soyad}`.trim()).join(', ');
  const borc = unit.balance?.borc ?? 0;
  const subtitle = [
    formatFloor(unit.kat),
    openInvite ? tr.units.pendingInvite(openInvite.kod) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListRow
      isLast={isLast}
      left={<UnitTile name={unit.ad} tone={toneOf(status)} />}
      title={names || tr.units.noResidents}
      subtitle={subtitle || undefined}
      right={
        <View style={styles.right}>
          {borc > 0 ? (
            <AppText
              variant="subhead"
              weight="600"
              tabular
              color={status === 'gecikti' ? 'danger' : 'text'}
            >
              {formatMoney(borc, { decimals: false })}
            </AppText>
          ) : null}
          <Badge status={status} />
        </View>
      }
      onPress={() => router.push({ pathname: '/yonetici/daireler/[id]', params: { id: unit.id } })}
      accessibilityLabel={`${tr.common.unit} ${unit.ad}, ${names || tr.units.noResidents}, ${tr.status[status]}${
        borc > 0 ? `, ${formatMoney(borc)}` : ''
      }`}
      testID={`unit-${unit.ad}`}
    />
  );
}

const styles = StyleSheet.create({
  filter: { marginBottom: spacing.lg },
  summary: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  summaryItem: {
    flex: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  right: { alignItems: 'flex-end', gap: spacing.xs, marginLeft: spacing.sm },
  emptyFilter: { marginTop: spacing.xxl },
});
