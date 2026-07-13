import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';

const VISUAL_MIN_INTERVAL_MS = 140;
const VISUAL_BURST_WINDOW_MS = 2000;
const VISUAL_MAX_BURST = 10;
const MAX_ACTIVE_BURSTS = 16;
const COMBO_IDLE_MS = 650;

export type PulseTapVariant = 'heart' | 'pulse' | 'spark';

export type PulseTapBurst = {
  id: string;
  xOffset: number;
  variant: PulseTapVariant;
};

const VARIANTS: PulseTapVariant[] = ['heart', 'pulse', 'spark'];

type Options = {
  /** Fired once per accepted tap — wire to `useLivePulseBroadcast().queueTap`. */
  onEngagement?: () => boolean | void;
};

function pickVariant(tapIndex: number): PulseTapVariant {
  return VARIANTS[tapIndex % VARIANTS.length];
}

/** Local Pulse Tap visuals with debounce + burst limits; engagement is delegated to caller. */
export function usePulseTapReaction(options?: Options) {
  const [bursts, setBursts] = useState<PulseTapBurst[]>([]);
  const [comboFlash, setComboFlash] = useState<number | null>(null);

  const lastVisualRef = useRef(0);
  const burstCountRef = useRef(0);
  const burstWindowStartRef = useRef(0);
  const windowTapCountRef = useRef(0);
  const comboFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const comboHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapIndexRef = useRef(0);
  const onEngagementRef = useRef(options?.onEngagement);
  onEngagementRef.current = options?.onEngagement;

  const dismissBurst = useCallback((id: string) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const flushCombo = useCallback(() => {
    const count = windowTapCountRef.current;
    windowTapCountRef.current = 0;
    if (count >= 2) {
      setComboFlash(count);
      if (comboHideTimerRef.current) clearTimeout(comboHideTimerRef.current);
      comboHideTimerRef.current = setTimeout(() => setComboFlash(null), 950);
    }
  }, []);

  const triggerPulse = useCallback((): boolean => {
    const now = Date.now();
    onEngagementRef.current?.();

    if (now - burstWindowStartRef.current > VISUAL_BURST_WINDOW_MS) {
      flushCombo();
      burstWindowStartRef.current = now;
      burstCountRef.current = 0;
      windowTapCountRef.current = 0;
    }

    windowTapCountRef.current += 1;

    if (now - lastVisualRef.current < VISUAL_MIN_INTERVAL_MS) {
      if (comboFlushTimerRef.current) clearTimeout(comboFlushTimerRef.current);
      comboFlushTimerRef.current = setTimeout(flushCombo, COMBO_IDLE_MS);
      return false;
    }
    if (burstCountRef.current >= VISUAL_MAX_BURST) {
      if (comboFlushTimerRef.current) clearTimeout(comboFlushTimerRef.current);
      comboFlushTimerRef.current = setTimeout(flushCombo, COMBO_IDLE_MS);
      return false;
    }

    lastVisualRef.current = now;
    burstCountRef.current += 1;
    tapIndexRef.current += 1;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const id = `${now}-${Math.random().toString(36).slice(2, 7)}`;
    const xOffset = (Math.random() - 0.5) * 56;
    const variant = pickVariant(tapIndexRef.current);

    setBursts((prev) => [...prev.slice(-(MAX_ACTIVE_BURSTS - 1)), { id, xOffset, variant }]);

    if (comboFlushTimerRef.current) clearTimeout(comboFlushTimerRef.current);
    comboFlushTimerRef.current = setTimeout(flushCombo, COMBO_IDLE_MS);

    return true;
  }, [flushCombo]);

  useEffect(() => {
    return () => {
      if (comboFlushTimerRef.current) clearTimeout(comboFlushTimerRef.current);
      if (comboHideTimerRef.current) clearTimeout(comboHideTimerRef.current);
    };
  }, []);

  return { bursts, comboFlash, triggerPulse, dismissBurst };
}
