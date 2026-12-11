import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { contentMaxWidth, spacing, useTheme } from '@/theme';

import { withSides } from './Screen';

type Props = {
  children: ReactNode;
  footer?: ReactNode;
  edges?: Edge[];
  contentStyle?: ViewStyle;
  headerOffset?: number;
};

export function KeyboardScreen({
  children,
  footer,
  edges = ['bottom'],
  contentStyle,
  headerOffset = 0,
}: Props) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={withSides(edges)}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerOffset}
      >
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={[styles.content, styles.column, contentStyle]}
        >
          {children}
        </ScrollView>
        {footer ? <View style={[styles.footer, styles.column]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
});
