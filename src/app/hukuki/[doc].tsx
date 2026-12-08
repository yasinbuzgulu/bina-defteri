import { Stack, useLocalSearchParams } from 'expo-router';
import { FileText } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, EmptyState, Screen } from '@/components';
import { tr } from '@/i18n/tr';
import { legalDocs, type LegalDocKey } from '@/legal/docs';
import { spacing } from '@/theme';

/** Hukuki metin görüntüleyici: /hukuki/kvkk, /hukuki/gizlilik, /hukuki/sartlar */
export default function LegalDocScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = legalDocs[doc as LegalDocKey];
  if (!d)
    return (
      <Screen>
        <EmptyState icon={FileText} title={tr.legal.notFound} body="" />
      </Screen>
    );
  return (
    <Screen>
      <Stack.Screen options={{ title: d.title }} />
      <AppText variant="footnote" color="textTertiary" style={styles.updated}>
        {tr.legal.updated(d.updated)}
      </AppText>
      <AppText variant="body" style={styles.intro}>
        {d.intro}
      </AppText>
      {d.sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <AppText variant="headline" accessibilityRole="header">
            {s.heading}
          </AppText>
          {s.body.map((p, i) => (
            <AppText key={i} variant="body" color="textSecondary">
              {p}
            </AppText>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  updated: { marginBottom: spacing.sm },
  intro: { marginBottom: spacing.xl },
  section: { gap: spacing.sm, marginBottom: spacing.xl },
});
