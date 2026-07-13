/** Production project ref — migrations 286–304 applied (Phase 14). */
const PRODUCTION_SUPABASE_PROJECT_REF = 'sakrlbmzmfvdywqgyqxh';

/**
 * Dev-only: warn when Metro points at an unexpected hosted Supabase project
 * (not local, not production). Staging/local are opt-in via `.env.local`.
 */
export function warnOnboardingWipProductionSupabaseTarget(url: string): void {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return;

  const trimmed = url.trim();
  if (!trimmed) return;

  try {
    const { hostname } = new URL(trimmed);
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.endsWith('.local') ||
      hostname.startsWith(`${PRODUCTION_SUPABASE_PROJECT_REF}.`)
    ) {
      return;
    }

    if (hostname.endsWith('.supabase.co')) {
      console.warn(
        '[supabase] Hosted Supabase URL is not production (`sakrlbmzmfvdywqgyqxh`). ' +
          'If this is intentional (staging), ignore. Otherwise set EXPO_PUBLIC_SUPABASE_URL in `.env.local` ' +
          'and restart Metro with --clear.',
      );
    }
  } catch {
    /* ignore malformed URL */
  }
}
