import { BellRing } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Icon } from '@/components';
import { tr } from '@/i18n/tr';
import { radius, spacing, useTheme } from '@/theme';

import {
  dismissPushPrompt,
  enablePush,
  getPushStatus,
  isPushPromptDismissed,
  type PushStatus,
} from './push';

/**
 * Bildirim izni bağlamında istenir: duyurular ekranında, gerekçesiyle.
 * İlk açılışta sistem penceresi çıkmaz; kullanıcı "Bildirimleri aç"a dokunursa sorulur.
 */
export function PushPrompt() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([getPushStatus(), isPushPromptDismissed()])
      .then(([s, d]) => {
        if (!alive) return;
        setStatus(s);
        setHidden(d);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (hidden || !status || status === 'granted' || status === 'unsupported') return null;

  const later = () => {
    setHidden(true);
    dismissPushPrompt().catch(() => undefined);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
          <Icon icon={BellRing} size={20} color="primary" />
        </View>
        <View style={styles.text}>
          <AppText variant="headline">{tr.announcements.pushTitle}</AppText>
          <AppText variant="subhead" color="textSecondary">
            {status === 'denied' ? tr.announcements.pushDenied : tr.announcements.pushBody}
          </AppText>
        </View>
      </View>
      <View style={styles.actions}>
        <Button
          title={tr.announcements.pushLater}
          variant="plain"
          size="small"
          style={styles.action}
          onPress={later}
        />
        {status === 'denied' ? (
          <Button
            title={tr.announcements.pushOpenSettings}
            variant="tinted"
            size="small"
            style={styles.action}
            onPress={() => Linking.openSettings().catch(() => undefined)}
          />
        ) : (
          <Button
            title={tr.announcements.pushEnable}
            variant="tinted"
            size="small"
            style={styles.action}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              const s = await enablePush().catch(() => 'denied' as const);
              setBusy(false);
              setStatus(s);
            }}
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
