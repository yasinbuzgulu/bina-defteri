import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBuilding } from '@/features/building/BuildingProvider';
import { tr } from '@/i18n/tr';
import { supabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme';

export type TourKind = 'yonetim' | 'sakin';
type Step = { target?: string; title: string; body: string };
const BUBBLE_ROOM = 240;
type Rect = { x: number; y: number; width: number; height: number };

type Node = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };
const Targets = createContext<Map<string, Node | null> | null>(null);

export function TourTarget({ id, children }: { id: string; children: ReactNode }) {
  const map = useContext(Targets);
  return (
    <View collapsable={false} ref={(v) => void map?.set(id, v)}>
      {children}
    </View>
  );
}

/** Rol başına bir kez: o rolle ilk girişte ve rol değişince (sakin → yönetici) gösterilir. */
export function TourHost({
  kind,
  steps,
  replay,
  children,
}: {
  kind: TourKind;
  steps: readonly Step[];
  replay?: boolean;
  children: ReactNode;
}) {
  const { profile, userId } = useAuth();
  const { building } = useBuilding();
  const qc = useQueryClient();
  const [targets] = useState(() => new Map<string, Node | null>());
  const [closed, setClosed] = useState(false);
  const [settled, setSettled] = useState(false);
  const seen = profile?.gorulen_turlar?.includes(kind) ?? true;
  const open = settled && !closed && (replay || (!!profile && !seen));

  // iOS, kapanmakta olan bir sayfanın (ör. apartman kurulumu) üstüne yeni katman açmayı sessizce reddeder.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 700);
    return () => clearTimeout(timer);
  }, []);

  const close = useCallback(() => {
    setClosed(true);
    // Demo hesabı herkesin ortak hesabı (App Store incelemesi dahil); tur her girişte görünsün.
    if (seen || building?.is_demo) return;
    supabase
      .rpc('mark_tour_seen', { p_tur: kind })
      .then(() => qc.invalidateQueries({ queryKey: ['profile', userId] }));
  }, [seen, building?.is_demo, kind, qc, userId]);

  return (
    <Targets.Provider value={targets}>
      {children}
      {open ? <TourOverlay steps={steps} targets={targets} onClose={close} /> : null}
    </Targets.Provider>
  );
}

function TourOverlay({
  steps,
  targets,
  onClose,
}: {
  steps: readonly Step[];
  targets: Map<string, Node | null>;
  onClose: () => void;
}) {
  const [i, setI] = useState(0);
  const [measured, setMeasured] = useState<{ target: string; rect: Rect } | null>(null);
  const { width, height } = useWindowDimensions();
  const { colors } = useTheme();
  const step = steps[i];
  const last = i === steps.length - 1;
  const rect = measured && measured.target === step.target ? measured.rect : null;

  useEffect(() => {
    const target = step.target;
    const node = target ? targets.get(target) : null;
    if (!target || !node) return;
    const id = requestAnimationFrame(() =>
      node.measureInWindow((x, y, w, h) => {
        if (w > 0 && h > 0 && y + h < height * 0.8)
          setMeasured({ target, rect: { x, y, width: w, height: h } });
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [step.target, targets, height]);

  const hole = useMemo(() => {
    if (!rect) return null;
    // Balon hedefin üstüne ya da altına sığmıyorsa (yatay telefon) vurgu yerine ortada gösterilir.
    if (Math.max(rect.y, height - rect.y - rect.height) < BUBBLE_ROOM) return null;
    const pad = spacing.sm;
    const x = Math.max(rect.x - pad, 0);
    const y = Math.max(rect.y - pad, 0);
    return { x, y, w: Math.min(rect.width + pad * 2, width - x), h: rect.height + pad * 2 };
  }, [rect, width, height]);

  const below = hole ? height - hole.y - hole.h > hole.y : false;
  const dim = colors.overlay.replace(/[\d.]+\)$/, '0.62)');

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      {hole ? (
        <>
          <View
            style={[
              styles.dim,
              { backgroundColor: dim, top: 0, left: 0, right: 0, height: hole.y },
            ]}
          />
          <View
            style={[
              styles.dim,
              { backgroundColor: dim, top: hole.y + hole.h, left: 0, right: 0, bottom: 0 },
            ]}
          />
          <View
            style={[
              styles.dim,
              { backgroundColor: dim, top: hole.y, height: hole.h, left: 0, width: hole.x },
            ]}
          />
          <View
            style={[
              styles.dim,
              {
                backgroundColor: dim,
                top: hole.y,
                height: hole.h,
                left: hole.x + hole.w,
                right: 0,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.ring,
              {
                borderColor: colors.accent,
                top: hole.y,
                left: hole.x,
                width: hole.w,
                height: hole.h,
              },
            ]}
          />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: dim }]} />
      )}
      <View
        style={[
          styles.bubbleWrap,
          hole
            ? below
              ? { top: hole.y + hole.h + spacing.md }
              : { bottom: height - hole.y + spacing.md }
            : styles.center,
        ]}
        pointerEvents="box-none"
      >
        <View accessibilityViewIsModal style={[styles.bubble, { backgroundColor: colors.surface }]}>
          <AppText variant="caption" color="textTertiary">
            {tr.tour.step(i + 1, steps.length)}
          </AppText>
          <AppText variant="headline" accessibilityRole="header">
            {step.title}
          </AppText>
          <AppText variant="subhead" color="textSecondary">
            {step.body}
          </AppText>
          <View style={styles.actions}>
            {last ? (
              <View />
            ) : (
              <Button title={tr.tour.skip} variant="plain" size="small" onPress={onClose} />
            )}
            <View style={styles.right}>
              {i > 0 ? (
                <Button
                  title={tr.tour.back}
                  variant="tinted"
                  size="small"
                  onPress={() => setI(i - 1)}
                />
              ) : null}
              <Button
                title={last ? tr.tour.finish : tr.tour.next}
                size="small"
                onPress={() => (last ? onClose() : setI(i + 1))}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute' },
  ring: { position: 'absolute', borderWidth: 3, borderRadius: radius.lg },
  bubbleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  center: { top: 0, bottom: 0, justifyContent: 'center' },
  bubble: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  right: { flexDirection: 'row', gap: spacing.sm },
});
