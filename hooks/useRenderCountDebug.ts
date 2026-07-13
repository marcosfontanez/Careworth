import { useEffect, useRef } from 'react';
import {
  perfDebugEnabled,
  perfDebugMarkRenderEnd,
  perfDebugMarkRenderStart,
  perfDebugRecordRender,
} from '@/lib/perf/performanceDebug';

/**
 * Dev-only render counter + slow-render warning for a component instance.
 * No-op in production / when `EXPO_PUBLIC_PERF_DEBUG=0`.
 */
export function useRenderCountDebug(component: string, id?: string, warnAfter = 10): void {
  const t0 = perfDebugMarkRenderStart();

  if (perfDebugEnabled) {
    perfDebugRecordRender(component, id, warnAfter);
  }

  useEffect(() => {
    perfDebugMarkRenderEnd(component, t0, id);
  });
}
