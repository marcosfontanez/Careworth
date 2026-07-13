import type { ImageSourcePropType } from 'react-native';

import {
  CLASS_OF_2026_BORDER_ASSET,
  CLASS_OF_2026_INNER_OPENING_FRAC,
  PULSE_CLASS_OF_2026_FRAME_SLUG,
  SHOP_SLUGS_CLASS_OF_2026,
  isClassOf2026FrameSlug,
} from '@/lib/borders/premiumBorderConfig';
import {
  PULSE_SHARK_WEEK_FRAME_SLUG,
  isSharkWeekShopSlug,
} from '@/lib/borders/sharkWeekConfig';
import {
  PULSE_RETRO_80S_NEON_FRAME_SLUG,
  PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG,
  RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
  RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
  RETRO_80S_BORDER_ASSET,
  HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
} from '@/lib/customization/packAssetCatalog';
import {
  referenceDateForLeaderboardFrame,
  type MonthlyLeaderboardRasterCollection,
} from '@/lib/borders/monthlyLeaderboardPrizes';
import type { ShopItemRow } from '@/lib/shop/types';
import type { PulseAvatarFrame } from '@/types';

export { PULSE_CLASS_OF_2026_FRAME_SLUG, isClassOf2026FrameSlug, PULSE_RETRO_80S_NEON_FRAME_SLUG, PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG };

/**
 * Bundled podium / Solstice ring PNGs: the inner transparent opening diameter is ~52–57% of the
 * square canvas (alpha-tested). With `contentFit="contain"`, the outer view must be at least
 * `photoDiameter / RASTER_PODIUM_INNER_OPENING_FRAC` or the metal overlaps the face.
 */
export const RASTER_PODIUM_INNER_OPENING_FRAC = 0.5;

/** Outer square (px) that fits `photoDiameter` inside the ring’s inner hole + ornament padding. */
export function rasterRingOuterBoxSide(
  photoDiameter: number,
  innerOpeningFrac: number = RASTER_PODIUM_INNER_OPENING_FRAC,
): number {
  const pad = Math.max(12, Math.round(photoDiameter * 0.2));
  const fromPadOnly = photoDiameter + pad;
  const toFitInnerHole = Math.ceil(photoDiameter / Math.max(0.28, Math.min(0.92, innerOpeningFrac)));
  return Math.max(fromPadOnly, toFitInnerHole);
}

export type PulseRingRasterResolved = {
  source: ImageSourcePropType | null;
  innerOpeningFrac: number;
  photoOffsetYFrac: number;
  photoScale: number;
};

function defaultRasterResolved(
  source: ImageSourcePropType | null,
  innerOpeningFrac: number,
  photoOffsetYFrac = 0,
  photoScale = 1,
): PulseRingRasterResolved {
  return { source, innerOpeningFrac, photoOffsetYFrac, photoScale };
}

function resolveLeaderboardPrizeRasterLayout(
  frame: {
    slug?: string | null;
    prizeTier?: PulseAvatarFrame['prizeTier'];
    monthStart?: string | null;
  },
): PulseRingRasterResolved {
  const refDate = referenceDateForLeaderboardFrame(frame);
  const tier = frame.prizeTier;
  const baseInner = podiumTierInnerOpeningFrac(tier, refDate);
  const layoutMul = podiumTierLayoutInnerOpeningMul(tier, refDate);
  return defaultRasterResolved(
    podiumPulseRingSource(tier, refDate),
    Math.min(0.92, baseInner * layoutMul),
    podiumTierPhotoOffsetYFrac(tier, refDate),
    podiumTierPhotoScale(tier, refDate),
  );
}

/** Catalog slug for the bundled beta-tester raster ring (see migration 105). */
export const PULSE_BETA_FRAME_SLUG = 'beta-tester-border';

/** Matches `pulse_avatar_frames.slug` + `shop_items.metadata.pulse_frame_slug` (migration 128). */
export const PULSE_PRIDE_MONTH_2026_FRAME_SLUG = 'pride-month-2026-border';

/** Mother’s Day 2026 limited shop drop (migration 133). */
export const PULSE_MOTHERS_DAY_2026_FRAME_SLUG = 'mothers-day-2026-border';

/** Father’s Day 2026 free shop drop (migration 232). */
export const PULSE_FATHERS_DAY_2026_FRAME_SLUG = 'fathers-day-2026-border';

/** July 4th 2026 free shop drop (migration 326). */
export const PULSE_JULY_4TH_2026_FRAME_SLUG = 'july-4th-2026-border';

/** Juneteenth 2026 charity IAP border (migration 135). */
export const PULSE_JUNETEENTH_2026_FRAME_SLUG = 'juneteenth-2026-border';

/** World Chocolate Day 2026 charity IAP border (migration 332). */
export const PULSE_WORLD_CHOCOLATE_DAY_2026_FRAME_SLUG = 'world-chocolate-day-2026-border';

/** May 2026 flagship shop border — Emerald Renewal (migration 138). */
export const PULSE_EMERALD_RENEWAL_MAY_2026_FRAME_SLUG = 'emerald-renewal-may-2026-border';

const BETA_TESTER_BORDER =
  require('../assets/images/pulse-rings/beta-tester-border.png') as ImageSourcePropType;

const PRIDE_MONTH_2026_BORDER =
  require('../assets/images/pulse-rings/pride-month-2026-border.png') as ImageSourcePropType;

const MOTHERS_DAY_2026_BORDER =
  require('../assets/images/pulse-rings/mothers-day-2026-border.png') as ImageSourcePropType;

const FATHERS_DAY_2026_BORDER =
  require('../assets/images/pulse-rings/fathers-day-2026-border.png') as ImageSourcePropType;

const JULY_4TH_2026_BORDER =
  require('../assets/images/pulse-rings/july-4th-2026-border.png') as ImageSourcePropType;

const JUNETEENTH_2026_BORDER =
  require('../assets/images/pulse-rings/juneteenth-2026-border.png') as ImageSourcePropType;

const WORLD_CHOCOLATE_DAY_2026_BORDER =
  require('../assets/images/pulse-rings/world-chocolate-day-2026-border.png') as ImageSourcePropType;

const EMERALD_RENEWAL_MAY_2026_BORDER =
  require('../assets/images/pulse-rings/emerald-renewal-may-2026-border.png') as ImageSourcePropType;

/**
 * Diameter of the transparent “hole” in the beta-tester PNG as a fraction of
 * the square canvas edge (same meaning as {@link RASTER_PODIUM_INNER_OPENING_FRAC}).
 *
 * The art file has a **wide** inner opening; using too small a value here makes
 * `rasterRingOuterBoxSide` inflate the wrapper so the photo looks tiny (large
 * dark gap). Tune against `assets/images/pulse-rings/beta-tester-border.png`.
 */
export const RASTER_BETA_TESTER_INNER_OPENING_FRAC = 0.71;

/** Measured from processed `pride-month-2026-border.png` (transparent hole / square edge). */
export const RASTER_PRIDE_MONTH_2026_INNER_OPENING_FRAC = 0.562;

/** Measured from matted `mothers-day-2026-border.png` (2026 art swap). */
export const RASTER_MOTHERS_DAY_2026_INNER_OPENING_FRAC = 0.699;

/** Measured from processed `fathers-day-2026-border.png` (transparent hole / square edge). */
export const RASTER_FATHERS_DAY_2026_INNER_OPENING_FRAC = 0.621;

/** Measured from processed `july-4th-2026-border.png` (transparent hole / square edge). */
export const RASTER_JULY_4TH_2026_INNER_OPENING_FRAC = 0.564;

/** Measured from processed `juneteenth-2026-border.png` (transparent hole / square edge). */
export const RASTER_JUNETEENTH_2026_INNER_OPENING_FRAC = 0.582;

/** Measured from processed `world-chocolate-day-2026-border.png` (green-screen removal). */
export const RASTER_WORLD_CHOCOLATE_DAY_2026_INNER_OPENING_FRAC = 0.633;

/** Measured from processed `emerald-renewal-may-2026-border.png` (transparent hole / square edge). */
export const RASTER_EMERALD_RENEWAL_MAY_2026_INNER_OPENING_FRAC = 0.535;

/** Shop slugs that use the bundled beta-tester PNG in listings (matches pulse_avatar_frames). */
const SHOP_SLUGS_BETA_RASTER = new Set(['border_beta_pioneer', 'beta-pioneer', 'beta_pioneer']);

const SHOP_SLUGS_PRIDE_2026 = new Set(['border-pride-month-2026', 'border_pride_month_2026']);

const SHOP_SLUGS_MOTHERS_DAY_2026 = new Set([
  'border-mothers-day-2026',
  'border_mothers_day_2026',
]);

const SHOP_SLUGS_FATHERS_DAY_2026 = new Set([
  'border-fathers-day-2026',
  'border_fathers_day_2026',
]);

const SHOP_SLUGS_JULY_4TH_2026 = new Set([
  'border-july-4th-2026-free',
  'border_july_4th_2026_free',
]);

const SHOP_SLUGS_JUNETEENTH_2026 = new Set([
  'border-juneteenth-2026-charity',
  'border_juneteenth_2026_charity',
]);

const SHOP_SLUGS_WORLD_CHOCOLATE_DAY_2026 = new Set([
  'border-world-chocolate-day-2026-charity',
  'border_world_chocolate_day_2026_charity',
]);

const SHOP_SLUGS_EMERALD_RENEWAL_MAY_2026 = new Set([
  'border-emerald-renewal-may-2026',
  'border_emerald_renewal_may_2026',
]);

const SHOP_SLUGS_RETRO_80S_NEON = new Set(['border-retro-80s-neon', 'border_retro_80s_neon']);

const SHOP_SLUGS_HEALTHCARE_HORROR_STORIES = new Set([
  'border-healthcare-horror-stories',
  'border_healthcare_horror_stories',
]);

/**
 * Bundled raster for Pulse Shop previews when the row has no remote `image_url` yet.
 * Monthly champion rows use tier podium PNGs via {@link leaderboardChampionBundledRaster}.
 */
export function shopItemBundledRasterPreview(
  item: ShopItemRow,
): { source: ImageSourcePropType; innerOpeningFrac: number } | null {
  if (item.type !== 'border') return null;
  const lb = leaderboardChampionBundledRaster(item);
  if (lb) return lb;
  const slug = String(item.slug ?? '').trim().toLowerCase();
  const slugNorm = slug.replace(/-/g, '_');
  if (SHOP_SLUGS_BETA_RASTER.has(slug) || SHOP_SLUGS_BETA_RASTER.has(slugNorm)) {
    return { source: BETA_TESTER_BORDER, innerOpeningFrac: RASTER_BETA_TESTER_INNER_OPENING_FRAC };
  }
  if (SHOP_SLUGS_PRIDE_2026.has(slug) || SHOP_SLUGS_PRIDE_2026.has(slugNorm)) {
    return { source: PRIDE_MONTH_2026_BORDER, innerOpeningFrac: RASTER_PRIDE_MONTH_2026_INNER_OPENING_FRAC };
  }
  if (SHOP_SLUGS_MOTHERS_DAY_2026.has(slug) || SHOP_SLUGS_MOTHERS_DAY_2026.has(slugNorm)) {
    return {
      source: MOTHERS_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_MOTHERS_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_FATHERS_DAY_2026.has(slug) || SHOP_SLUGS_FATHERS_DAY_2026.has(slugNorm)) {
    return {
      source: FATHERS_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_FATHERS_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_JULY_4TH_2026.has(slug) || SHOP_SLUGS_JULY_4TH_2026.has(slugNorm)) {
    return {
      source: JULY_4TH_2026_BORDER,
      innerOpeningFrac: RASTER_JULY_4TH_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_JUNETEENTH_2026.has(slug) || SHOP_SLUGS_JUNETEENTH_2026.has(slugNorm)) {
    return {
      source: JUNETEENTH_2026_BORDER,
      innerOpeningFrac: RASTER_JUNETEENTH_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_WORLD_CHOCOLATE_DAY_2026.has(slug) || SHOP_SLUGS_WORLD_CHOCOLATE_DAY_2026.has(slugNorm)) {
    return {
      source: WORLD_CHOCOLATE_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_WORLD_CHOCOLATE_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_EMERALD_RENEWAL_MAY_2026.has(slug) || SHOP_SLUGS_EMERALD_RENEWAL_MAY_2026.has(slugNorm)) {
    return {
      source: EMERALD_RENEWAL_MAY_2026_BORDER,
      innerOpeningFrac: RASTER_EMERALD_RENEWAL_MAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_CLASS_OF_2026.has(slug) || SHOP_SLUGS_CLASS_OF_2026.has(slugNorm)) {
    return {
      source: CLASS_OF_2026_BORDER_ASSET,
      innerOpeningFrac: CLASS_OF_2026_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_RETRO_80S_NEON.has(slug) || SHOP_SLUGS_RETRO_80S_NEON.has(slugNorm)) {
    return {
      source: RETRO_80S_BORDER_ASSET,
      innerOpeningFrac: RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
    };
  }
  if (SHOP_SLUGS_HEALTHCARE_HORROR_STORIES.has(slug) || SHOP_SLUGS_HEALTHCARE_HORROR_STORIES.has(slugNorm)) {
    return {
      source: HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
      innerOpeningFrac: RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
    };
  }
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  if (meta?.pulse_frame_slug === PULSE_BETA_FRAME_SLUG) {
    return { source: BETA_TESTER_BORDER, innerOpeningFrac: RASTER_BETA_TESTER_INNER_OPENING_FRAC };
  }
  if (meta?.pulse_frame_slug === PULSE_PRIDE_MONTH_2026_FRAME_SLUG) {
    return { source: PRIDE_MONTH_2026_BORDER, innerOpeningFrac: RASTER_PRIDE_MONTH_2026_INNER_OPENING_FRAC };
  }
  if (meta?.pulse_frame_slug === PULSE_MOTHERS_DAY_2026_FRAME_SLUG) {
    return {
      source: MOTHERS_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_MOTHERS_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_FATHERS_DAY_2026_FRAME_SLUG) {
    return {
      source: FATHERS_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_FATHERS_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_JULY_4TH_2026_FRAME_SLUG) {
    return {
      source: JULY_4TH_2026_BORDER,
      innerOpeningFrac: RASTER_JULY_4TH_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_JUNETEENTH_2026_FRAME_SLUG) {
    return {
      source: JUNETEENTH_2026_BORDER,
      innerOpeningFrac: RASTER_JUNETEENTH_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_WORLD_CHOCOLATE_DAY_2026_FRAME_SLUG) {
    return {
      source: WORLD_CHOCOLATE_DAY_2026_BORDER,
      innerOpeningFrac: RASTER_WORLD_CHOCOLATE_DAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_EMERALD_RENEWAL_MAY_2026_FRAME_SLUG) {
    return {
      source: EMERALD_RENEWAL_MAY_2026_BORDER,
      innerOpeningFrac: RASTER_EMERALD_RENEWAL_MAY_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_CLASS_OF_2026_FRAME_SLUG) {
    return {
      source: CLASS_OF_2026_BORDER_ASSET,
      innerOpeningFrac: CLASS_OF_2026_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_RETRO_80S_NEON_FRAME_SLUG) {
    return {
      source: RETRO_80S_BORDER_ASSET,
      innerOpeningFrac: RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
    };
  }
  if (meta?.pulse_frame_slug === PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG) {
    return {
      source: HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
      innerOpeningFrac: RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
    };
  }
  return null;
}

export function shopItemIsRetro80sNeonBorder(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  const slug = String(item.slug ?? '').trim().toLowerCase();
  const slugNorm = slug.replace(/-/g, '_');
  if (SHOP_SLUGS_RETRO_80S_NEON.has(slug) || SHOP_SLUGS_RETRO_80S_NEON.has(slugNorm)) return true;
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  return meta?.pulse_frame_slug === PULSE_RETRO_80S_NEON_FRAME_SLUG;
}

export function shopItemIsHealthcareHorrorStoriesBorder(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  const slug = String(item.slug ?? '').trim().toLowerCase();
  const slugNorm = slug.replace(/-/g, '_');
  if (SHOP_SLUGS_HEALTHCARE_HORROR_STORIES.has(slug) || SHOP_SLUGS_HEALTHCARE_HORROR_STORIES.has(slugNorm)) {
    return true;
  }
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  return meta?.pulse_frame_slug === PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG;
}

export function resolvePulseRingRaster(frame: {
  slug?: string | null;
  prizeTier?: PulseAvatarFrame['prizeTier'];
  monthStart?: string | null;
} | null | undefined): PulseRingRasterResolved {
  if (!frame) {
    return defaultRasterResolved(null, RASTER_PODIUM_INNER_OPENING_FRAC);
  }
  if (frame.slug === PULSE_BETA_FRAME_SLUG) {
    return defaultRasterResolved(BETA_TESTER_BORDER, RASTER_BETA_TESTER_INNER_OPENING_FRAC);
  }
  if (frame.slug === PULSE_PRIDE_MONTH_2026_FRAME_SLUG) {
    return defaultRasterResolved(PRIDE_MONTH_2026_BORDER, RASTER_PRIDE_MONTH_2026_INNER_OPENING_FRAC);
  }
  if (frame.slug === PULSE_MOTHERS_DAY_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      MOTHERS_DAY_2026_BORDER,
      RASTER_MOTHERS_DAY_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_FATHERS_DAY_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      FATHERS_DAY_2026_BORDER,
      RASTER_FATHERS_DAY_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_JULY_4TH_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      JULY_4TH_2026_BORDER,
      RASTER_JULY_4TH_2026_INNER_OPENING_FRAC,
      -0.022,
      1.05,
    );
  }
  if (frame.slug === PULSE_JUNETEENTH_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      JUNETEENTH_2026_BORDER,
      RASTER_JUNETEENTH_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_WORLD_CHOCOLATE_DAY_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      WORLD_CHOCOLATE_DAY_2026_BORDER,
      RASTER_WORLD_CHOCOLATE_DAY_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_EMERALD_RENEWAL_MAY_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      EMERALD_RENEWAL_MAY_2026_BORDER,
      RASTER_EMERALD_RENEWAL_MAY_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_CLASS_OF_2026_FRAME_SLUG) {
    return defaultRasterResolved(
      CLASS_OF_2026_BORDER_ASSET,
      CLASS_OF_2026_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_RETRO_80S_NEON_FRAME_SLUG) {
    return defaultRasterResolved(
      RETRO_80S_BORDER_ASSET,
      RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
    );
  }
  if (frame.slug === PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG) {
    return defaultRasterResolved(
      HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
      RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
    );
  }
  if (
    frame.prizeTier === 'gold' ||
    frame.prizeTier === 'silver' ||
    frame.prizeTier === 'bronze'
  ) {
    return resolveLeaderboardPrizeRasterLayout(frame);
  }
  return defaultRasterResolved(null, RASTER_PODIUM_INNER_OPENING_FRAC);
}

/** Pulse Shop row for the Class of 2026 graduation flagship border. */
export function shopItemIsClassOf2026(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  if (meta?.pulse_frame_slug === PULSE_CLASS_OF_2026_FRAME_SLUG) return true;
  const s = String(item.slug ?? '').trim().toLowerCase();
  const n = s.replace(/-/g, '_');
  return SHOP_SLUGS_CLASS_OF_2026.has(s) || SHOP_SLUGS_CLASS_OF_2026.has(n);
}

/** Equipped frame: procedural Emerald Renewal motion (EKG + sparkles). */
export function isEmeraldRenewalMay2026PulseFrameSlug(slug: string | null | undefined): boolean {
  return String(slug ?? '').trim().toLowerCase() === PULSE_EMERALD_RENEWAL_MAY_2026_FRAME_SLUG;
}

/** Pulse Shop row for Emerald Renewal flagship border. */
export function shopItemIsEmeraldRenewalMay2026(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  if (meta?.pulse_frame_slug === PULSE_EMERALD_RENEWAL_MAY_2026_FRAME_SLUG) return true;
  const s = String(item.slug ?? '').trim().toLowerCase();
  const n = s.replace(/-/g, '_');
  return SHOP_SLUGS_EMERALD_RENEWAL_MAY_2026.has(s) || SHOP_SLUGS_EMERALD_RENEWAL_MAY_2026.has(n);
}

/** Pulse Shop row for Shark Week animated collectible border. */
export function shopItemIsSharkWeek(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  const meta = item.metadata as { pulse_frame_slug?: string } | null | undefined;
  if (meta?.pulse_frame_slug === PULSE_SHARK_WEEK_FRAME_SLUG) return true;
  return isSharkWeekShopSlug(item.slug);
}

/** Default podium rings (non–June 2026). */
const PODIUM_GOLD = require('../assets/images/pulse-rings/podium-gold.png') as ImageSourcePropType;
const PODIUM_SILVER = require('../assets/images/pulse-rings/podium-silver.png') as ImageSourcePropType;
const PODIUM_BRONZE = require('../assets/images/pulse-rings/podium-bronze.png') as ImageSourcePropType;

export type { MonthlyLeaderboardRasterCollection } from '@/lib/borders/monthlyLeaderboardPrizes';
export {
  leaderboardCollectionForFrame,
  leaderboardCollectionForFrameSlug,
} from '@/lib/borders/monthlyLeaderboardPrizes';

/** Summer Solstice Collection — June 2026 global monthly prizes (same gold / silver / bronze tiers). */
const SOLSTICE_GOLD =
  require('../assets/images/pulse-rings/summer-solstice-2026-gold.png') as ImageSourcePropType;
const SOLSTICE_SILVER =
  require('../assets/images/pulse-rings/summer-solstice-2026-silver.png') as ImageSourcePropType;
const SOLSTICE_BRONZE =
  require('../assets/images/pulse-rings/summer-solstice-2026-bronze.png') as ImageSourcePropType;

/** Independence Day Collection — July 2026 global monthly prizes. */
const INDEPENDENCE_GOLD =
  require('../assets/images/pulse-rings/independence-day-2026-gold.png') as ImageSourcePropType;
const INDEPENDENCE_SILVER =
  require('../assets/images/pulse-rings/independence-day-2026-silver.png') as ImageSourcePropType;
const INDEPENDENCE_BRONZE =
  require('../assets/images/pulse-rings/independence-day-2026-bronze.png') as ImageSourcePropType;

/**
 * When true, gold/silver/bronze `prizeTier` frames use the Summer Solstice raster set.
 * Uses the device-local calendar (June = month index 5).
 */
export function isSummerSolstice2026PulseCollectionActive(date: Date = new Date()): boolean {
  return date.getFullYear() === 2026 && date.getMonth() === 5;
}

/** July 2026 — Independence Day leaderboard prize rasters (local calendar month index 6). */
export function isJuly2026IndependenceLeaderboardActive(date: Date = new Date()): boolean {
  return date.getFullYear() === 2026 && date.getMonth() === 6;
}

export function activeMonthlyLeaderboardRasterCollection(
  date: Date = new Date(),
): MonthlyLeaderboardRasterCollection {
  if (isSummerSolstice2026PulseCollectionActive(date)) return 'june-solstice';
  if (isJuly2026IndependenceLeaderboardActive(date)) return 'july-independence';
  return 'legacy';
}

/**
 * Raster ring overlay for global monthly top-5 tiers only.
 * Other `prizeTier` values keep the procedural neon ring from DB colors.
 */
export function podiumPulseRingSource(
  tier: PulseAvatarFrame['prizeTier'] | undefined,
  referenceDate: Date = new Date(),
): ImageSourcePropType | null {
  const collection = activeMonthlyLeaderboardRasterCollection(referenceDate);
  if (tier === 'gold') {
    if (collection === 'june-solstice') return SOLSTICE_GOLD;
    if (collection === 'july-independence') return INDEPENDENCE_GOLD;
    return PODIUM_GOLD;
  }
  if (tier === 'silver') {
    if (collection === 'june-solstice') return SOLSTICE_SILVER;
    if (collection === 'july-independence') return INDEPENDENCE_SILVER;
    return PODIUM_SILVER;
  }
  if (tier === 'bronze') {
    if (collection === 'june-solstice') return SOLSTICE_BRONZE;
    if (collection === 'july-independence') return INDEPENDENCE_BRONZE;
    return PODIUM_BRONZE;
  }
  return null;
}

/** Measured from processed July 2026 Independence PNGs (`scripts/process-july-2026-leaderboard-borders.mjs`). */
export const RASTER_INDEPENDENCE_2026_GOLD_INNER_OPENING_FRAC = 0.473;
export const RASTER_INDEPENDENCE_2026_SILVER_INNER_OPENING_FRAC = 0.623;
export const RASTER_INDEPENDENCE_2026_BRONZE_INNER_OPENING_FRAC = 0.611;
/** Nudge face below the gold top star / firework burst — negative lifts away from bottom banner. */
export const RASTER_INDEPENDENCE_2026_GOLD_PHOTO_OFFSET_Y_FRAC = -0.034;
export const RASTER_INDEPENDENCE_2026_SILVER_PHOTO_OFFSET_Y_FRAC = -0.018;
export const RASTER_INDEPENDENCE_2026_BRONZE_PHOTO_OFFSET_Y_FRAC = -0.012;
/** Slightly enlarge the face so it fills the oval inner opening. */
export const RASTER_INDEPENDENCE_2026_GOLD_PHOTO_SCALE = 1.08;
export const RASTER_INDEPENDENCE_2026_SILVER_PHOTO_SCALE = 1.05;
export const RASTER_INDEPENDENCE_2026_BRONZE_PHOTO_SCALE = 1.04;
/** Tighter outer box so the tall ornate frame wraps the photo more closely. */
export const RASTER_INDEPENDENCE_2026_GOLD_LAYOUT_INNER_MUL = 1.12;
export const RASTER_INDEPENDENCE_2026_SILVER_LAYOUT_INNER_MUL = 1.08;
export const RASTER_INDEPENDENCE_2026_BRONZE_LAYOUT_INNER_MUL = 1.06;

/** Measured from processed June 2026 Solstice PNGs (`scripts/process-summer-solstice-borders.mjs`). */
export const RASTER_SOLSTICE_2026_GOLD_INNER_OPENING_FRAC = 0.566;
/** Measured from export __2__ (icy silver Solstice art). */
export const RASTER_SOLSTICE_2026_SILVER_INNER_OPENING_FRAC = 0.68;
/** Measured from export __3__ (copper/bronze Solstice art). */
export const RASTER_SOLSTICE_2026_BRONZE_INNER_OPENING_FRAC = 0.58;

/** Vertical nudge so faces sit in the Solstice inner hole (fraction of outer box). */
export const RASTER_SOLSTICE_2026_GOLD_PHOTO_OFFSET_Y_FRAC = 0.025;
export const RASTER_SOLSTICE_2026_SILVER_PHOTO_OFFSET_Y_FRAC = 0.037;

/** Inner “hole” diameter / canvas width — aligns avatar photo under podium / Solstice rasters. */
export function podiumTierInnerOpeningFrac(
  tier: PulseAvatarFrame['prizeTier'] | undefined,
  referenceDate: Date = new Date(),
): number {
  if (tier !== 'gold' && tier !== 'silver' && tier !== 'bronze') {
    return RASTER_PODIUM_INNER_OPENING_FRAC;
  }
  const collection = activeMonthlyLeaderboardRasterCollection(referenceDate);
  if (collection === 'june-solstice') {
    if (tier === 'gold') return RASTER_SOLSTICE_2026_GOLD_INNER_OPENING_FRAC;
    if (tier === 'silver') return RASTER_SOLSTICE_2026_SILVER_INNER_OPENING_FRAC;
    return RASTER_SOLSTICE_2026_BRONZE_INNER_OPENING_FRAC;
  }
  if (collection === 'july-independence') {
    if (tier === 'gold') return RASTER_INDEPENDENCE_2026_GOLD_INNER_OPENING_FRAC;
    if (tier === 'silver') return RASTER_INDEPENDENCE_2026_SILVER_INNER_OPENING_FRAC;
    return RASTER_INDEPENDENCE_2026_BRONZE_INNER_OPENING_FRAC;
  }
  return RASTER_PODIUM_INNER_OPENING_FRAC;
}

/** Nudge photo inside raster PNG inner hole (0 = centered). */
export function podiumTierPhotoOffsetYFrac(
  tier: PulseAvatarFrame['prizeTier'] | undefined,
  referenceDate: Date = new Date(),
): number {
  const collection = activeMonthlyLeaderboardRasterCollection(referenceDate);
  if (collection === 'june-solstice') {
    if (tier === 'gold') return RASTER_SOLSTICE_2026_GOLD_PHOTO_OFFSET_Y_FRAC;
    if (tier === 'silver') return RASTER_SOLSTICE_2026_SILVER_PHOTO_OFFSET_Y_FRAC;
    return 0;
  }
  if (collection === 'july-independence') {
    if (tier === 'gold') return RASTER_INDEPENDENCE_2026_GOLD_PHOTO_OFFSET_Y_FRAC;
    if (tier === 'silver') return RASTER_INDEPENDENCE_2026_SILVER_PHOTO_OFFSET_Y_FRAC;
    return RASTER_INDEPENDENCE_2026_BRONZE_PHOTO_OFFSET_Y_FRAC;
  }
  return 0;
}

export function podiumTierPhotoScale(
  tier: PulseAvatarFrame['prizeTier'] | undefined,
  referenceDate: Date = new Date(),
): number {
  const collection = activeMonthlyLeaderboardRasterCollection(referenceDate);
  if (collection === 'july-independence') {
    if (tier === 'gold') return RASTER_INDEPENDENCE_2026_GOLD_PHOTO_SCALE;
    if (tier === 'silver') return RASTER_INDEPENDENCE_2026_SILVER_PHOTO_SCALE;
    return RASTER_INDEPENDENCE_2026_BRONZE_PHOTO_SCALE;
  }
  return 1;
}

export function podiumTierLayoutInnerOpeningMul(
  tier: PulseAvatarFrame['prizeTier'] | undefined,
  referenceDate: Date = new Date(),
): number {
  const collection = activeMonthlyLeaderboardRasterCollection(referenceDate);
  if (collection === 'july-independence') {
    if (tier === 'gold') return RASTER_INDEPENDENCE_2026_GOLD_LAYOUT_INNER_MUL;
    if (tier === 'silver') return RASTER_INDEPENDENCE_2026_SILVER_LAYOUT_INNER_MUL;
    return RASTER_INDEPENDENCE_2026_BRONZE_LAYOUT_INNER_MUL;
  }
  return 1;
}

function leaderboardChampionBundledRaster(
  item: ShopItemRow,
): { source: ImageSourcePropType; innerOpeningFrac: number } | null {
  if (item.type !== 'border') return null;
  const st = String(item.source_type ?? '').toLowerCase();
  const um = String(item.unlock_method ?? '').toLowerCase();
  const isLb = st === 'leaderboard_reward' || um === 'leaderboard_rank';
  if (!isLb) return null;
  const rp = item.rank_place;
  if (typeof rp !== 'number' || rp < 1 || rp > 5) return null;
  const tier: PulseAvatarFrame['prizeTier'] =
    rp === 1 ? 'gold' : rp === 2 || rp === 3 ? 'silver' : 'bronze';
  const source = podiumPulseRingSource(tier);
  if (!source) return null;
  return { source, innerOpeningFrac: podiumTierInnerOpeningFrac(tier) };
}
