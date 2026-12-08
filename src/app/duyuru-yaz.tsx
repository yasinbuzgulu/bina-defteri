import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  KeyboardScreen,
  ListSection,
  ModalCancel,
  MultiChipGroup,
  ReceiptPicker,
  SegmentedControl,
  SwitchRow,
  TextField,
  useToast,
  type PickedImage,
} from '@/components';
import { usePublishAnnouncement } from '@/features/announcements/api';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { useUnits } from '@/features/units/api';
import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';
import { spacing } from '@/theme';

type Target = 'tumu' | 'secili';

/** DY-01: duyuru yaz. Hedef tüm apartman ya da seçili daireler; "önemli" yalnız yönetimde. */
export default function ComposeAnnouncement() {
  const { building, isManager, canPost } = useBuilding();
  const { userId } = useAuth();
  const units = useUnits(isManager ? building?.id : undefined);
  const publish = usePublishAnnouncement(building?.id ?? '', userId ?? null);
  const toast = useToast();
  const [baslik, setBaslik] = useState('');
  const [metin, setMetin] = useState('');
  const [foto, setFoto] = useState<PickedImage | null>(null);
  const [target, setTarget] = useState<Target>('tumu');
  const [selected, setSelected] = useState<string[]>([]);
  const [onemli, setOnemli] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!canPost) return;
    if (!baslik.trim()) return setError(tr.announcements.titleRequired);
    if (target === 'secili' && selected.length === 0) return setError(tr.errors.daire_secilmedi);
    publish.mutate(
      {
        baslik: baslik.trim(),
        metin: metin.trim(),
        onemli: isManager && onemli,
        hedefUnitIds: target === 'secili' ? selected : null,
        foto,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          toast(tr.announcements.published);
          router.back();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const all = units.data ?? [];
  return (
    <>
      <ModalCancel />
      <KeyboardScreen
        headerOffset={60}
        footer={
          <Button
            title={tr.announcements.publish}
            onPress={submit}
            loading={publish.isPending}
            disabled={!canPost}
          />
        }
      >
        <TextField
          label={tr.announcements.titleLabel}
          placeholder={tr.announcements.titlePlaceholder}
          value={baslik}
          onChangeText={(t) => {
            setBaslik(t);
            setError(null);
          }}
          maxLength={120}
          autoFocus
          returnKeyType="next"
        />
        <TextField
          label={tr.announcements.bodyLabel}
          placeholder={tr.announcements.bodyPlaceholder}
          value={metin}
          onChangeText={setMetin}
          maxLength={4000}
          multiline
          style={styles.body}
          optional
        />
        <ReceiptPicker label={tr.announcements.photo} value={foto} onChange={setFoto} />

        {isManager ? (
          <View style={styles.gap}>
            <AppText variant="subhead" weight="600" style={styles.label}>
              {tr.announcements.target}
            </AppText>
            <SegmentedControl<Target>
              value={target}
              onChange={setTarget}
              options={[
                { value: 'tumu', label: tr.announcements.everyone },
                { value: 'secili', label: tr.announcements.selected },
              ]}
            />
            {target === 'secili' ? (
              <View style={styles.gap}>
                <MultiChipGroup
                  value={selected}
                  onChange={(v) => {
                    setSelected(v);
                    setError(null);
                  }}
                  options={all.map((u) => ({ value: u.id, label: u.ad }))}
                />
                {selected.length ? (
                  <AppText variant="footnote" color="textSecondary" style={styles.hint}>
                    {tr.announcements.targetUnits(selected.length)}
                  </AppText>
                ) : null}
              </View>
            ) : null}
            <View style={styles.gap}>
              <ListSection footer={tr.announcements.importantBody}>
                <SwitchRow
                  title={tr.announcements.importantTitle}
                  value={onemli}
                  onChange={setOnemli}
                />
              </ListSection>
            </View>
          </View>
        ) : null}

        {error ? (
          <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </KeyboardScreen>
    </>
  );
}

const styles = StyleSheet.create({
  body: { minHeight: 120, textAlignVertical: 'top' },
  label: { marginBottom: spacing.sm },
  gap: { marginTop: spacing.lg },
  hint: { marginTop: spacing.sm },
});
