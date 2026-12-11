import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Building2,
  Compass,
  EyeOff,
  FileText,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  Trash2,
  Users,
  Mail,
  Pencil,
  Phone,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  BuildingAvatar,
  HeroCard,
  Icon,
  ListRow,
  ListSection,
  PersonAvatar,
  Screen,
  useToast,
} from '@/components';
import { useBlocks, useBlockUser } from '@/features/announcements/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { confirm, showActions } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { supabase } from '@/lib/supabase';
import { minTouch, radius, spacing } from '@/theme';

export function ProfileScreen() {
  const { profile, email, signOut, userId } = useAuth();
  const blocks = useBlocks(userId);
  const unblock = useBlockUser(userId);
  const toast = useToast();
  const blocked = blocks.data ?? [];
  const { memberships, building, isManager, role } = useBuilding();
  const name = `${profile?.ad ?? ''} ${profile?.soyad ?? ''}`.trim();
  return (
    <Screen>
      <View style={styles.hero}>
        <HeroCard>
          <View style={styles.idRow}>
            <PersonAvatar name={name || email || '?'} size={60} inverted />
            <View style={styles.idText}>
              <AppText variant="title2" color="onHero" numberOfLines={2}>
                {name || email || ''}
              </AppText>
              {role ? (
                <AppText variant="subhead" color="onHeroMuted">
                  {building ? `${tr.role[role]} · ${building.ad}` : tr.role[role]}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={[styles.contact, { borderTopColor: 'rgba(255,255,255,0.14)' }]}>
            {email ? <ContactLine icon={Mail} text={email} /> : null}
            {profile?.telefon ? (
              <ContactLine icon={Phone} text={formatPhone(profile.telefon)} />
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr.profile.editProfile}
            onPress={() => router.push('/profil-tamamla')}
            style={({ pressed }) => [styles.edit, pressed && { opacity: 0.7 }]}
          >
            <Icon icon={Pencil} size={16} rawColor="#FFFFFF" />
            <AppText variant="subhead" weight="600" rawColor="#FFFFFF">
              {tr.profile.editProfile}
            </AppText>
          </Pressable>
        </HeroCard>
      </View>

      {building ? (
        <ListSection header={tr.profile.buildings}>
          <ListRow
            left={<BuildingAvatar name={building.ad} uri={building.logo_url} />}
            title={building.ad}
            subtitle={role ? tr.role[role] : undefined}
            onPress={(memberships?.length ?? 0) > 1 ? () => router.push('/apartmanlar') : undefined}
          />
          {isManager ? (
            <ListRow
              icon={Settings}
              title={tr.profile.buildingSettings}
              onPress={() => router.push('/ayarlar')}
            />
          ) : null}
          {isManager ? (
            <ListRow icon={Users} title={tr.profile.team} onPress={() => router.push('/yonetim')} />
          ) : null}
          <ListRow
            icon={KeyRound}
            title={tr.profile.joinWithCode}
            onPress={() => router.push('/davet-kodu')}
          />
          <ListRow
            icon={Building2}
            title={tr.building.addAnother}
            onPress={() => router.push('/apartman-yeni')}
          />
        </ListSection>
      ) : null}

      {blocked.length ? (
        <ListSection>
          <ListRow
            icon={EyeOff}
            title={tr.announcements.hiddenPeople}
            value={String(blocked.length)}
            onPress={() =>
              showActions(
                tr.announcements.hiddenPeople,
                blocked.map((b) => ({
                  label: `${tr.announcements.unhide}: ${
                    `${b.profile?.ad ?? ''} ${b.profile?.soyad ?? ''}`.trim() || '—'
                  }`,
                  onPress: () =>
                    unblock.mutate(
                      { blocked: b.blocked, block: false },
                      { onSuccess: () => toast(tr.announcements.unhidden) },
                    ),
                })),
              )
            }
          />
        </ListSection>
      ) : null}

      {building ? (
        <ListSection>
          <ListRow
            icon={Compass}
            title={tr.tour.replay}
            onPress={() =>
              router.navigate({
                pathname: isManager ? '/yonetici/ana' : '/sakin/ana',
                params: { tur: '1' },
              })
            }
          />
        </ListSection>
      ) : null}

      <ListSection header={tr.profile.legal}>
        <ListRow
          icon={Shield}
          title={tr.profile.privacy}
          onPress={() => router.push('/hukuki/gizlilik')}
        />
        <ListRow
          icon={FileText}
          title={tr.profile.kvkk}
          onPress={() => router.push('/hukuki/kvkk')}
        />
        <ListRow
          icon={FileText}
          title={tr.profile.terms}
          onPress={() => router.push('/hukuki/sartlar')}
        />
      </ListSection>

      <ListSection>
        <ListRow
          icon={LogOut}
          title={tr.profile.signOut}
          destructive
          iconBg="dangerSoft"
          chevron={false}
          onPress={() =>
            confirm(tr.profile.signOut, tr.profile.signOutConfirm, tr.profile.signOut, signOut)
          }
        />
        <ListRow
          icon={Trash2}
          title={tr.profile.deleteAccount}
          destructive
          iconBg="dangerSoft"
          chevron={false}
          onPress={() =>
            confirm(
              tr.profile.deleteTitle,
              tr.profile.deleteMessage,
              tr.profile.deleteConfirm,
              async () => {
                const { error } = await supabase.rpc('delete_my_account');
                if (error) return toast(errorMessage(error));
                toast(tr.profile.deleted);
                await signOut().catch(() => undefined);
              },
            )
          }
        />
      </ListSection>
      <View style={styles.version}>
        <AppText variant="footnote" color="textTertiary" align="center">
          {tr.profile.version(Constants.expoConfig?.version ?? '1.0.0')}
        </AppText>
      </View>
    </Screen>
  );
}

function ContactLine({ icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <View style={styles.contactLine}>
      <Icon icon={icon} size={15} rawColor="rgba(255,255,255,0.72)" />
      <AppText variant="subhead" color="onHeroMuted" numberOfLines={1} style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  version: { marginTop: spacing.sm },
  hero: { marginBottom: spacing.xxl },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  idText: { flex: 1, gap: 2 },
  contact: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.xs + 2,
  },
  contactLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    minHeight: minTouch,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: spacing.md,
  },
});
