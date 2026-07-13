import { useCallback, useMemo, useRef, useState } from 'react';

const IDLE_MS = 140;

/**
 * Tracks whether the user is actively scrolling a parent ScrollView.
 * Use to pause blur, border FX, and board motion while the finger is moving.
 *
 * Optional `onScrollingChange` — Feed uses this to publish scroll motion without
 * storing scroll state in FlatList `extraData`.
 */
export function useScrollInteractionGate(onScrollingChange?: (isScrolling: boolean) => void) {
  const [isScrolling, setIsScrolling] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onScrollingChange);
  onChangeRef.current = onScrollingChange;

  const markScrolling = useCallback(() => {
    if (idleTimer.current) {
      clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
    setIsScrolling(true);
    onChangeRef.current?.(true);
  }, []);

  const markIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      idleTimer.current = null;
      setIsScrolling(false);
      onChangeRef.current?.(false);
    }, IDLE_MS);
  }, []);

  const scrollHandlers = useMemo(
    () => ({
      onScrollBeginDrag: markScrolling,
      onMomentumScrollBegin: markScrolling,
      onScrollEndDrag: markIdle,
      onMomentumScrollEnd: markIdle,
      scrollEventThrottle: 16 as const,
    }),
    [markIdle, markScrolling],
  );

  return { isScrolling, scrollHandlers };
}
