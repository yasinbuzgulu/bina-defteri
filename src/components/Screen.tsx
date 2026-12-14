import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { contentMaxWidth, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { useTabTitle } from './TabStack';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: ReactNode;
  contentStyle?: ViewStyle;
  edges?: Edge[];
  testID?: string;
};

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  footer,
  contentStyle,
  edges = [],
  testID,
}: Props) {
  const { colors } = useTheme();
  const tabTitle = useTabTitle();
  const heading = tabTitle ? (
    <AppText variant="largeTitle" accessibilityRole="header" style={styles.heading}>
      {tabTitle}
    </AppText>
  ) : null;
  return (
    <SafeAreaView
      edges={withSides(edges)}
      style={[styles.flex, { backgroundColor: colors.background }]}
      testID={testID}
    >
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={[styles.content, styles.column, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={colors.textTertiary}
              />
            ) : undefined
          }
        >
          {heading}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.content, styles.column, contentStyle]}>
          {heading}
          {children}
        </View>
      )}
      {footer ? (
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.footer,
            { backgroundColor: colors.background, borderTopColor: colors.hairline },
          ]}
        >
          <View style={styles.column}>{footer}</View>
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}

// Yatay telefonda çentik ve köşeler yanlarda kalır.
export const withSides = (edges: Edge[]): Edge[] => [...new Set<Edge>([...edges, 'left', 'right'])];

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heading: { marginBottom: spacing.md },
  column: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.huge },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
