import { router } from 'expo-router';
import { Building2, ChevronRight, KeyRound, type LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, BrandMark, Button, Icon, Navigate } from '@/components';
import { useAuth } from '@/features/auth/AuthProvider';
import { tr } from '@/i18n/tr';
import { cardShadow, contentMaxWidth, minTouch, radius, spacing, useTheme } from '@/theme';

export default function Start() {
  const { session, profile, signOut } = useAuth();
  const { colors } = useTheme();
  if (session === null) return <Navigate href="/" />;
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <BrandMark size={56} variant="tile" />
        <AppText variant="largeTitle" accessibilityRole="header" style={styles.title}>
          {tr.start.title(profile?.ad ?? '')}
        </AppText>
        <AppText variant="body" color="textSecondary">
          {tr.start.body}
        </AppText>
        <View style={styles.choices}>
          <Choice
            icon={Building2}
            title={tr.start.createTitle}
            body={tr.start.createBody}
            onPress={() => router.push('/apartman-yeni')}
            testID="start-create"
          />
          <Choice
            icon={KeyRound}
            title={tr.start.joinTitle}
            body={tr.start.joinBody}
            onPress={() => router.push('/davet-kodu')}
            testID="start-join"
          />
        </View>
        <View style={styles.spacer} />
        <Button title={tr.profile.signOut} variant="plain" size="medium" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Choice({
  icon,
  title,
  body,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  onPress: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        cardShadow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.hairline,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.choiceIcon, { backgroundColor: colors.surfaceMuted }]}>
        <Icon icon={icon} size={24} color="primary" />
      </View>
      <View style={styles.choiceText}>
        <AppText variant="headline">{title}</AppText>
        <AppText variant="subhead" color="textSecondary">
          {body}
        </AppText>
      </View>
      <Icon icon={ChevronRight} size={20} color="textTertiary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  spacer: { flex: 1 },
  title: { marginTop: spacing.lg },
  choices: { gap: spacing.md, marginTop: spacing.xxl },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: minTouch * 2,
  },
  choiceIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: { flex: 1, gap: 2 },
});
