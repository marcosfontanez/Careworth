import { useCallback, useEffect, useRef } from 'react';

import { analytics } from '@/lib/analytics';

const FLUSH_MS = 1500;
const WINDOW_MS = 10_000;
const MAX_TAPS_PER_WINDOW = 20;

/** Batches live pulse/heart engagement for analytics — max ~1 flush / 1.5s, 20 / 10s. */
export function useLivePulseBroadcast(streamId: string | undefined, enabled: boolean) {
  const pendingRef = useRef(0);
  const windowStartRef = useRef(0);
  const windowCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    timerRef.current = null;
    const count = pendingRef.current;
    pendingRef.current = 0;
    if (!enabled || !streamId || count <= 0) return;
    analytics.track('live_pulse_tap', { stream_id: streamId, tap_count: count });
  }, [enabled, streamId]);

  const queueTap = useCallback((): boolean => {
    if (!enabled || !streamId) return false;
    const now = Date.now();
    if (now - windowStartRef.current > WINDOW_MS) {
      windowStartRef.current = now;
      windowCountRef.current = 0;
    }
    if (windowCountRef.current >= MAX_TAPS_PER_WINDOW) return false;

    windowCountRef.current += 1;
    pendingRef.current += 1;
    if (!timerRef.current) {
      timerRef.current = setTimeout(flush, FLUSH_MS);
    }
    return true;
  }, [enabled, streamId, flush]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (pendingRef.current > 0) flush();
    };
  }, [flush]);

  return { queueTap };
}
