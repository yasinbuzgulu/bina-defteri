import { Children, isValidElement, cloneElement, type ReactElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = {
  header?: string;
  footer?: string;
  children: ReactNode;
  headerRight?: ReactNode;
  /** 'settings': iOS ayar listesi (küçük büyük harf); 'title': içerik ekranları için başlık. */
  headerStyle?: 'settings' | 'title';
};

/** iOS "inset grouped" bölüm. Son satırın ayırıcı çizgisini otomatik kaldırır. */
export function ListSection({
  header,
  footer,
  children,
  headerRight,
  headerStyle = 'settings',
}: Props) {
  const { colors } = useTheme();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement<{
    isLast?: boolean;
  }>[];
  return (
    <View style={styles.wrap}>
      {(header || headerRight) && (
        <View style={styles.header}>
          {header && headerStyle === 'title' ? (
            <AppText variant="headline" accessibilityRole="header" style={styles.titleText}>
              {header}
            </AppText>
          ) : header ? (
            <AppText variant="footnote" color="textSecondary" style={styles.headerText}>
              {header.toLocaleUpperCase('tr-TR')}
            </AppText>
          ) : (
            <View />
          )}
          {headerRight}
        </View>
      )}
      <View style={[styles.box, { backgroundColor: colors.surface }]}>
        {items.map((child, i) => cloneElement(child, { isLast: i === items.length - 1 }))}
      </View>
      {footer ? (
        <AppText variant="footnote" color="textSecondary" style={styles.footer}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  titleText: { marginLeft: spacing.xs - spacing.lg },
  wrap: { marginBottom: spacing.xxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  headerText: { letterSpacing: 0.3 },
  box: { borderRadius: radius.md, overflow: 'hidden' },
  footer: { paddingHorizontal: spacing.lg, marginTop: spacing.sm },
});
