import { CheckCircle2 } from 'lucide-react-native';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

const ToastContext = createContext<(message: string) => void>(() => {});

/** Kısa onay mesajı ("Kopyalandı"). VoiceOver için canlı bölge. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const show = useCallback((m: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(m);
    timer.current = setTimeout(() => setMessage(null), 2200);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { paddingTop: insets.top + spacing.sm }]}
      >
        {message ? (
          <Animated.View
            entering={FadeInUp.duration(180)}
            exiting={FadeOutUp.duration(160)}
            accessibilityLiveRegion="polite"
            style={[styles.toast, { backgroundColor: colors.text }]}
          >
            <Icon icon={CheckCircle2} size={18} color="background" />
            <AppText variant="subhead" weight="600" color="background">
              {message}
            </AppText>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  toast: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
});
