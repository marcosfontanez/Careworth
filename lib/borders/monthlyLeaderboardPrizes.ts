/**
 * Monthly global Pulse leaderboard prizes (gold / silver / bronze).
 *
 * **Invariant:** Each award month is its own archived collection in
 * `pulse_avatar_frames` (slug `YYYY-MM-{tier}`, unique `month_start`).
 * Winners keep that exact row in `user_pulse_avatar_frames` forever — art
 * must never roll forward when a new month's prizes ship.
 *
 * **Adding a new month:**
 * 1. Migration — insert 3 `pulse_avatar_frames` rows for the month.
 * 2. Process bundled PNGs + register the month key below.
 * 3. Live leaderboard preview may still use today's calendar; owned frames
 *    always resolve from slug / `month_start` via this module.
 */

export type MonthlyLeaderboardRasterCollection = 'june-solstice' | 'july-independence' | 'legacy';

/** Award month (`YYYY-MM`) → bundled raster collection id. Extend on each rollout. */
export const MONTHLY_LEADERBOARD_AWARD_MONTHS: Record<string, MonthlyLeaderboardRasterCollection> = {
  '2026-06': 'june-solstice',
  '2026-07': 'july-independence',
};

const MONTHLY_PRIZE_SLUG_RE = /^(\d{4}-\d{2})-(gold|silver|bronze)$/;

export type MonthlyLeaderboardPrizeTier = 'gold' | 'silver' | 'bronze';

export function parseMonthlyLeaderboardPrizeSlug(slug: string | null | undefined): {
  monthKey: string;
  tier: MonthlyLeaderboardPrizeTier;
} | null {
  const m = String(slug ?? '')
    .trim()
    .toLowerCase()
    .match(MONTHLY_PRIZE_SLUG_RE);
  if (!m) return null;
  return { monthKey: m[1], tier: m[2] as MonthlyLeaderboardPrizeTier };
}

export function monthKeyFromLeaderboardPrizeFrame(frame: {
  slug?: string | null;
  monthStart?: string | null;
}): string | null {
  const parsed = parseMonthlyLeaderboardPrizeSlug(frame.slug);
  if (parsed) return parsed.monthKey;
  const ms = frame.monthStart?.trim();
  if (ms && /^\d{4}-\d{2}-\d{2}$/.test(ms)) return ms.slice(0, 7);
  return null;
}

export function isMonthlyLeaderboardPrizeFrame(frame: {
  slug?: string | null;
  monthStart?: string | null;
  prizeTier?: string | null;
}): boolean {
  if (parseMonthlyLeaderboardPrizeSlug(frame.slug)) return true;
  const mk = monthKeyFromLeaderboardPrizeFrame(frame);
  if (!mk) return false;
  const tier = frame.prizeTier;
  return tier === 'gold' || tier === 'silver' || tier === 'bronze';
}

export function leaderboardCollectionForAwardMonth(
  monthKey: string | null | undefined,
): MonthlyLeaderboardRasterCollection {
  if (!monthKey) return 'legacy';
  return MONTHLY_LEADERBOARD_AWARD_MONTHS[monthKey] ?? 'legacy';
}

/** Pinned collection for an owned / equipped prize frame — never uses today's date. */
export function leaderboardCollectionForFrame(frame: {
  slug?: string | null;
  monthStart?: string | null;
}): MonthlyLeaderboardRasterCollection {
  return leaderboardCollectionForAwardMonth(monthKeyFromLeaderboardPrizeFrame(frame));
}

/** @deprecated Prefer {@link leaderboardCollectionForFrame} — slug-only misses month_start-only rows. */
export function leaderboardCollectionForFrameSlug(
  slug: string | null | undefined,
): MonthlyLeaderboardRasterCollection | null {
  const collection = leaderboardCollectionForFrame({ slug });
  return collection === 'legacy' && !parseMonthlyLeaderboardPrizeSlug(slug) ? null : collection;
}

/**
 * Calendar anchor for podium raster helpers — derived from the frame's award
 * month, not the device clock. Unknown months use a fixed legacy date so they
 * never pick up the current month's art by accident.
 */
export function referenceDateForLeaderboardFrame(frame: {
  slug?: string | null;
  monthStart?: string | null;
}): Date {
  const monthKey = monthKeyFromLeaderboardPrizeFrame(frame);
  if (monthKey) {
    const [y, m] = monthKey.split('-').map(Number);
    if (y >= 2000 && m >= 1 && m <= 12) return new Date(y, m - 1, 15);
  }
  return new Date(2000, 0, 15);
}

export function formatMonthlyLeaderboardAwardLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 15).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

/** Vault / inventory copy — emphasizes the frozen award month. */
export function monthlyLeaderboardPrizeArchiveLabel(frame: {
  slug?: string | null;
  monthStart?: string | null;
  ringCaption?: string | null;
}): string | null {
  if (frame.ringCaption?.trim()) return frame.ringCaption.trim();
  const monthKey = monthKeyFromLeaderboardPrizeFrame(frame);
  if (!monthKey) return null;
  const parsed = parseMonthlyLeaderboardPrizeSlug(frame.slug);
  if (parsed) {
    return `${formatMonthlyLeaderboardAwardLabel(monthKey)} · ${parsed.tier.charAt(0).toUpperCase()}${parsed.tier.slice(1)}`;
  }
  return `${formatMonthlyLeaderboardAwardLabel(monthKey)} prize`;
}
