import { StyleSheet, Switch, View } from 'react-native';

import { minTouch, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  isLast?: boolean;
};

export function SwitchRow({ title, subtitle, value, onChange, disabled, isLast }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.main,
          !isLast && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.texts}>
          <AppText variant="body">{title}</AppText>
          {subtitle ? (
            <AppText variant="footnote" color="textSecondary">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          trackColor={{ true: colors.success, false: colors.border }}
          accessible
          accessibilityRole="switch"
          accessibilityState={{ checked: value, disabled }}
          accessibilityLabel={title}
          accessibilityHint={subtitle}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingLeft: spacing.lg },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingRight: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: minTouch + 6,
  },
  texts: { flex: 1, gap: 2 },
});
