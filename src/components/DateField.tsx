import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { formatDateLong, toISODate } from '@/lib/date';
import { minTouch, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = {
  label: string;
  /** YYYY-MM-DD */
  value: string;
  onChange: (iso: string) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  style?: ViewStyle;
};

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12);
}

/** Tarih seçimi: iOS'ta kompakt yerel seçici, Android'de diyalog. */
export function DateField({ label, value, onChange, maximumDate, minimumDate, style }: Props) {
  const { colors, scheme } = useTheme();
  const [open, setOpen] = useState(false);
  const date = parse(value);
  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
    >
      <AppText variant="body" style={styles.label}>
        {label}
      </AppText>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={date}
          mode="date"
          display="compact"
          locale="tr-TR"
          themeVariant={scheme}
          accentColor={colors.primary}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={(_, d) => d && onChange(toISODate(d))}
          accessibilityLabel={label}
        />
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${formatDateLong(value)}`}
            onPress={() => setOpen(true)}
            style={[styles.androidBtn, { backgroundColor: colors.surfaceMuted }]}
          >
            <AppText variant="body" color="primary">
              {formatDateLong(value)}
            </AppText>
          </Pressable>
          {open ? (
            <DateTimePicker
              value={date}
              mode="date"
              maximumDate={maximumDate}
              minimumDate={minimumDate}
              onChange={(e, d) => {
                setOpen(false);
                if (e.type === 'set' && d) onChange(toISODate(d));
              }}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    minHeight: minTouch + 6,
    marginBottom: spacing.lg,
  },
  label: { flex: 1 },
  androidBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
});
