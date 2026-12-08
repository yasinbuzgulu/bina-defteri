import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Building2,
  EyeOff,
  FileText,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, BuildingAvatar, ListRow, ListSection, Screen, useToast } from '@/components';
import { useBlocks, useBlockUser } from '@/features/announcements/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { confirm, showActions } from '@/lib/actionSheet';
import { errorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

/** Profil: hesap, apartmanlar, apartman ayarları (yönetici), hukuki, çıkış. */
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
      <ListSection>
        <ListRow
          icon={UserRound}
          title={name || email || ''}
          subtitle={[email, profile?.telefon].filter(Boolean).join(' · ')}
          onPress={() => router.push('/profil-tamamla')}
          accessibilityLabel={`${tr.profile.editProfile}: ${name}`}
        />
      </ListSection>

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

const styles = StyleSheet.create({ version: { marginTop: spacing.sm } });
