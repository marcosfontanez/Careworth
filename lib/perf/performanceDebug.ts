/**
 * Dev/staging performance diagnostics — never logs in production release builds.
 *
 * Enable: default on in `__DEV__`.
 * Disable: set `EXPO_PUBLIC_PERF_DEBUG=0` in `.env` or EAS env.
 *
 * Metro / Safari console tags:
 * - `[perfDebug]` render counts, slow renders, active border/video tallies
 */

export const perfDebugEnabled =
  typeof __DEV__ !== 'undefined' &&
  __DEV__ &&
  (typeof process === 'undefined' ||
    process.env?.EXPO_PUBLIC_PERF_DEBUG !== '0');

const renderCounts = new Map<string, number>();
let activeBorderAnimations = 0;
let activeFeedVideos = 0;

const SLOW_RENDER_MS = 12;

export function perfDebugLog(message: string, extra?: Record<string, unknown>): void {
  if (!perfDebugEnabled) return;
  const suffix =
    extra && Object.keys(extra).length > 0 ? ` ${JSON.stringify(extra)}` : '';
  console.log(`[perfDebug] ${message}${suffix}`);
}

export function perfDebugWarn(message: string, extra?: Record<string, unknown>): void {
  if (!perfDebugEnabled) return;
  const suffix =
    extra && Object.keys(extra).length > 0 ? ` ${JSON.stringify(extra)}` : '';
  console.warn(`[perfDebug] ${message}${suffix}`);
}

/** Bump a keyed render counter; warn when a cell/section remounts excessively. */
export function perfDebugRecordRender(component: string, id?: string, warnAfter = 10): number {
  if (!perfDebugEnabled) return 0;
  const key = id ? `${component}:${id}` : component;
  const next = (renderCounts.get(key) ?? 0) + 1;
  renderCounts.set(key, next);
  if (next === warnAfter) {
    perfDebugWarn(`${component} high render count`, { id, count: next });
  }
  return next;
}

/** Time a synchronous render path; warn when it exceeds budget. */
export function perfDebugMarkRenderStart(): number {
  return perfDebugEnabled && typeof performance !== 'undefined' ? performance.now() : 0;
}

export function perfDebugMarkRenderEnd(label: string, t0: number, id?: string): void {
  if (!perfDebugEnabled || !t0) return;
  const ms = performance.now() - t0;
  if (ms >= SLOW_RENDER_MS) {
    perfDebugWarn(`slow render ${label}`, { id, ms: Math.round(ms) });
  }
}

export function perfDebugSetActiveBorderAnimations(count: number): void {
  if (!perfDebugEnabled) return;
  activeBorderAnimations = Math.max(0, count);
}

export function perfDebugAdjustActiveBorderAnimations(delta: number): void {
  if (!perfDebugEnabled) return;
  activeBorderAnimations = Math.max(0, activeBorderAnimations + delta);
  if (activeBorderAnimations >= 4) {
    perfDebugWarn('many simultaneous border animations', { activeBorderAnimations });
  }
}

export function perfDebugSetActiveFeedVideos(count: number): void {
  if (!perfDebugEnabled) return;
  activeFeedVideos = Math.max(0, count);
  if (activeFeedVideos > 1) {
    perfDebugWarn('multiple feed videos marked active', { activeFeedVideos });
  }
}

export function perfDebugSnapshot(): {
  renderCounts: Record<string, number>;
  activeBorderAnimations: number;
  activeFeedVideos: number;
} {
  return {
    renderCounts: Object.fromEntries(renderCounts),
    activeBorderAnimations,
    activeFeedVideos,
  };
}

/** Reset counters between manual test runs (dev menu / reload). */
export function perfDebugResetCounters(): void {
  renderCounts.clear();
  activeBorderAnimations = 0;
  activeFeedVideos = 0;
}
