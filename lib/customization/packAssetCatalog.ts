import type { ImageSourcePropType } from 'react-native';
import type { PremiumAppThemeKey } from '@/theme/appThemes';
import type { ThemePackBannerKey, ThemePackBorderKey, ThemePackKey } from '@/theme/themePacks';

export type PackAssetRarity = 'premium' | 'legendary';
export type PackAssetUnlockType = 'theme_pack';

/** My Pulse cover strip — full width × 200px in layout; art is landscape 16:9 safe. */
export const MY_PULSE_BANNER_HEIGHT = 200;
export const RETRO_80S_BANNER_ASPECT = 16 / 9;
export const HEALTHCARE_HORROR_BANNER_ASPECT = 16 / 9;

export const RETRO_80S_BANNER_ASSET =
  require('../../assets/images/premium-packs/retro-80s-banner.jpg') as ImageSourcePropType;

export const HEALTHCARE_HORROR_STORIES_BANNER_ASSET =
  require('../../assets/images/premium-packs/healthcare-horror-stories-banner.jpg') as ImageSourcePropType;

export const RETRO_80S_BORDER_ASSET =
  require('../../assets/images/pulse-rings/retro-80s-neon-border.png') as ImageSourcePropType;

export const HEALTHCARE_HORROR_STORIES_BORDER_ASSET =
  require('../../assets/images/pulse-rings/healthcare-horror-stories-border.png') as ImageSourcePropType;

/** Matches `pulse_avatar_frames.slug` for future shop sync. */
export const PULSE_RETRO_80S_NEON_FRAME_SLUG = 'retro-80s-neon-border';
export const PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG = 'healthcare-horror-stories-border';

export const RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC = 0.612;
export const RASTER_RETRO_80S_NEON_OUTER_ARTWORK_FRAC = 0.943;

/** Health Care Horror Stories ring — ~64.5% center opening (1024² art, magenta matte). */
export const RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC = 0.645;
export const RASTER_HEALTHCARE_HORROR_OUTER_ARTWORK_FRAC = 0.966;

export type PremiumBannerCatalogEntry = {
  key: ThemePackBannerKey;
  name: string;
  description: string;
  packKey: ThemePackKey;
  themeKey: PremiumAppThemeKey;
  rarity: PackAssetRarity;
  unlockType: PackAssetUnlockType;
  unlockSource: 'theme_pack';
  asset: ImageSourcePropType;
  aspectRatio: number;
};

export type PremiumPackBorderCatalogEntry = {
  key: ThemePackBorderKey;
  name: string;
  description: string;
  packKey: ThemePackKey;
  themeKey: PremiumAppThemeKey;
  rarity: PackAssetRarity;
  unlockType: PackAssetUnlockType;
  unlockSource: 'theme_pack';
  frameSlug: string;
  futureShopSlug: string;
  asset: ImageSourcePropType;
  innerOpeningFrac: number;
  supportsNeonSweep: boolean;
};

export const RETRO_80S_BANNER_CATALOG: PremiumBannerCatalogEntry = {
  key: 'retro_80s_banner',
  name: 'Retro 80s Premium Banner',
  description:
    'Animated synthwave My Pulse header — sunset horizon, palm silhouettes, and neon pulses along the street grid.',
  packKey: 'theme_pack_retro_80s',
  themeKey: 'retro_80s',
  rarity: 'legendary',
  unlockType: 'theme_pack',
  unlockSource: 'theme_pack',
  asset: RETRO_80S_BANNER_ASSET,
  aspectRatio: RETRO_80S_BANNER_ASPECT,
};

export const HEALTHCARE_HORROR_STORIES_BANNER_CATALOG: PremiumBannerCatalogEntry = {
  key: 'healthcare_horror_stories_banner',
  name: 'Haunted Hospital Corridor Banner',
  description:
    'Cinematic ICU hallway — cold cyan monitor glow, distant crimson alarm wash, and subtle ECG pulse light.',
  packKey: 'theme_pack_healthcare_horror_stories',
  themeKey: 'healthcare_horror_stories',
  rarity: 'legendary',
  unlockType: 'theme_pack',
  unlockSource: 'theme_pack',
  asset: HEALTHCARE_HORROR_STORIES_BANNER_ASSET,
  aspectRatio: HEALTHCARE_HORROR_BANNER_ASPECT,
};

export const RETRO_80S_BORDER_CATALOG: PremiumPackBorderCatalogEntry = {
  key: 'retro_80s_border',
  name: 'Retro 80s Neon Frame',
  description:
    'A glowing synthwave profile frame with neon pink, electric cyan, violet glow, and retro arcade energy.',
  packKey: 'theme_pack_retro_80s',
  themeKey: 'retro_80s',
  rarity: 'legendary',
  unlockType: 'theme_pack',
  unlockSource: 'theme_pack',
  frameSlug: PULSE_RETRO_80S_NEON_FRAME_SLUG,
  futureShopSlug: 'border-retro-80s',
  asset: RETRO_80S_BORDER_ASSET,
  innerOpeningFrac: RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
  supportsNeonSweep: true,
};

export const HEALTHCARE_HORROR_STORIES_BORDER_CATALOG: PremiumPackBorderCatalogEntry = {
  key: 'healthcare_horror_stories_border',
  name: 'Medical Horror Monitor Frame',
  description:
    'Emergency pulse ring with cyan ECG arcs, surgical chrome structure, and restrained crimson warning accents.',
  packKey: 'theme_pack_healthcare_horror_stories',
  themeKey: 'healthcare_horror_stories',
  rarity: 'legendary',
  unlockType: 'theme_pack',
  unlockSource: 'theme_pack',
  frameSlug: PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG,
  futureShopSlug: 'border-healthcare-horror-stories',
  asset: HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
  innerOpeningFrac: RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
  supportsNeonSweep: true,
};

export const PREMIUM_BANNER_CATALOG: Record<ThemePackBannerKey, PremiumBannerCatalogEntry> = {
  retro_80s_banner: RETRO_80S_BANNER_CATALOG,
  healthcare_horror_stories_banner: HEALTHCARE_HORROR_STORIES_BANNER_CATALOG,
};

export const PREMIUM_PACK_BORDER_CATALOG: Record<ThemePackBorderKey, PremiumPackBorderCatalogEntry> = {
  retro_80s_border: RETRO_80S_BORDER_CATALOG,
  healthcare_horror_stories_border: HEALTHCARE_HORROR_STORIES_BORDER_CATALOG,
};

export function getPremiumBannerCatalogEntry(key: ThemePackBannerKey): PremiumBannerCatalogEntry {
  return PREMIUM_BANNER_CATALOG[key];
}

export function getPremiumPackBorderCatalogEntry(key: ThemePackBorderKey): PremiumPackBorderCatalogEntry {
  return PREMIUM_PACK_BORDER_CATALOG[key];
}
