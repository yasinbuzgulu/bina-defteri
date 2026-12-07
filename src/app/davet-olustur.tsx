import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, Share2, Ticket } from 'lucide-react-native';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  Icon,
  KeyboardScreen,
  ModalCancel,
  SegmentedControl,
  TextField,
  useToast,
} from '@/components';
import { useBuilding } from '@/features/building/BuildingProvider';
import { inviteLink, useCreateInvite } from '@/features/invites/api';
import { useUnits } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import type { Enums } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme';

type Tip = Enums<'occupancy_type'>;

/** DV-01: davet oluştur ve sistem paylaşım menüsüyle gönder. DV-04'teki sakini bağlamak için de kullanılır. */
export default function CreateInvite() {
  const p = useLocalSearchParams<{
    unit: string;
    occupancy?: string;
    ad?: string;
    soyad?: string;
    tip?: Tip;
  }>();
  const { building } = useBuilding();
  const units = useUnits(building?.id);
  const unit = units.data?.find((u) => u.id === p.unit);
  const [ad, setAd] = useState(p.ad ?? '');
  const [soyad, setSoyad] = useState(p.soyad ?? '');
  const [tip, setTip] = useState<Tip>(p.tip ?? 'ev_sahibi');
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const create = useCreateInvite(building?.id ?? '');
  const toast = useToast();
  const { colors } = useTheme();
  const linked = !!p.occupancy;
  const unitName = unit?.ad ?? '';

  const submit = () => {
    if (!ad.trim()) return setError(tr.errors.ad_gerekli);
    create.mutate(
      { unitId: p.unit, ad: ad.trim(), soyad: soyad.trim(), tip, occupancyId: p.occupancy },
      {
        onSuccess: (c) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setCode(c);
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const share = () =>
    code &&
    Share.share({
      message: tr.invite.shareMessage(building?.ad ?? '', unitName, code, inviteLink(code)),
    }).catch(() => undefined);

  const copy = async () => {
    if (!code) return;
    await Clipboard.setStringAsync(code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    toast(tr.common.copied);
  };

  if (code) {
    return (
      <KeyboardScreen
        footer={
          <>
            <Button title={tr.common.share} icon={Share2} onPress={share} testID="share-invite" />
            <Button title={tr.invite.copyCode} icon={Copy} variant="tinted" onPress={copy} />
            <Button
              title={tr.common.done}
              variant="plain"
              size="medium"
              onPress={() => router.back()}
            />
          </>
        }
      >
        <View style={styles.ready}>
          <View style={[styles.readyIcon, { backgroundColor: colors.successSoft }]}>
            <Icon icon={Ticket} size={30} color="success" />
          </View>
          <AppText variant="title2" align="center" accessibilityRole="header">
            {tr.invite.readyTitle}
          </AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {tr.invite.readyBody(`${ad} ${soyad}`.trim(), unitName)}
          </AppText>
          <Card style={styles.codeCard}>
            <AppText
              variant="title1"
              tabular
              align="center"
              selectable
              style={styles.code}
              accessibilityLabel={code.split('').join(' ')}
              testID="invite-code"
            >
              {`${code.slice(0, 4)} ${code.slice(4)}`}
            </AppText>
            <AppText variant="footnote" color="textTertiary" align="center">
              {tr.invite.body}
            </AppText>
          </Card>
        </View>
      </KeyboardScreen>
    );
  }

  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={tr.invite.create}
            onPress={submit}
            loading={create.isPending}
            testID="create-invite"
          />
        }
      >
        <AppText variant="subhead" color="textSecondary" style={styles.lead}>
          {`${tr.common.unit} ${unitName} · ${tr.invite.body}`}
        </AppText>
        <TextField
          label={tr.invite.firstName}
          value={ad}
          onChangeText={(v) => {
            setAd(v);
            setError(null);
          }}
          autoCapitalize="words"
          autoFocus={!linked}
          editable={!linked}
          error={error ?? undefined}
        />
        <TextField
          label={tr.invite.lastName}
          value={soyad}
          onChangeText={setSoyad}
          autoCapitalize="words"
          editable={!linked}
        />
        <AppText variant="subhead" weight="600" style={styles.typeLabel}>
          {tr.invite.typeLabel}
        </AppText>
        <SegmentedControl<Tip>
          value={tip}
          onChange={linked ? () => undefined : setTip}
          options={[
            { value: 'ev_sahibi', label: tr.occupancyType.ev_sahibi },
            { value: 'kiraci', label: tr.occupancyType.kiraci },
          ]}
        />
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.xl },
  typeLabel: { marginBottom: spacing.sm },
  ready: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xl },
  readyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCard: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    borderRadius: radius.lg,
  },
  code: { letterSpacing: 4, fontFamily: undefined },
});
