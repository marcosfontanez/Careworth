import type { PremiumAppThemeKey } from './appThemes';

export type ThemePackKey = 'theme_pack_retro_80s' | 'theme_pack_healthcare_horror_stories';

export type ThemePackBannerKey = 'retro_80s_banner' | 'healthcare_horror_stories_banner';

export type ThemePackBorderKey = 'retro_80s_border' | 'healthcare_horror_stories_border';

export type ThemePackProfileAccentKey =
  | 'retro_80s_profile_accent'
  | 'healthcare_horror_stories_profile_accent';

export type ThemePackCatalogStatus = 'available' | 'locked' | 'coming_soon' | 'owned' | 'preview';

/** Bonus Sparks included with every theme pack purchase (promo bucket). */
export const THEME_PACK_BONUS_SPARKS = 100;

export type ThemePackIncludedItem = {
  id: string;
  label: string;
  icon: string;
};

export type ThemePackDefinition = {
  packKey: ThemePackKey;
  themeKey: PremiumAppThemeKey;
  name: string;
  shortLabel: string;
  description: string;
  marketingSubtitle: string;
  unlockType: 'iap';
  /** Catalog display status — not user ownership. */
  catalogStatus: ThemePackCatalogStatus;
  priceDisplay: string;
  productIdIos: string;
  productIdAndroid: string;
  bannerKey: ThemePackBannerKey;
  bannerName: string;
  bannerDescription: string;
  borderKey: ThemePackBorderKey;
  borderName: string;
  borderDescription: string;
  profileAccentKey: ThemePackProfileAccentKey;
  bonusSparks: number;
  includedItems: readonly ThemePackIncludedItem[];
  swatches: readonly string[];
  previewUser: {
    displayName: string;
    handle: string;
    bio: string;
    tags: readonly string[];
  };
};

export const RETRO_80S_THEME_PACK: ThemePackDefinition = {
  packKey: 'theme_pack_retro_80s',
  themeKey: 'retro_80s',
  name: 'Retro 80s',
  shortLabel: '80s Vibes',
  description:
    'One purchase unlocks three premium pieces plus 100 bonus Sparks: Retro 80s app theme, animated synthwave My Pulse banner, and legendary neon profile border.',
  marketingSubtitle: 'Theme + banner + border + 100 Sparks — equip each in Customize.',
  unlockType: 'iap',
  catalogStatus: 'available',
  priceDisplay: '$4.99 Theme Pack',
  productIdIos: 'com.pulseverse.theme.retro_80s.ios',
  productIdAndroid: 'com.pulseverse.theme.retro_80s.android',
  bannerKey: 'retro_80s_banner',
  bannerName: 'Retro 80s Premium Banner',
  bannerDescription:
    'Animated synthwave My Pulse header — sunset horizon, palm silhouettes, and neon pulses along the street grid.',
  borderKey: 'retro_80s_border',
  borderName: 'Retro 80s Neon Frame',
  borderDescription:
    'A glowing synthwave profile frame with neon pink, electric cyan, violet glow, and retro arcade energy.',
  profileAccentKey: 'retro_80s_profile_accent',
  bonusSparks: THEME_PACK_BONUS_SPARKS,
  includedItems: [
    { id: 'theme', label: 'Retro 80s app & public profile theme', icon: 'color-palette' },
    { id: 'banner', label: 'Premium animated My Pulse banner (synthwave header)', icon: 'image' },
    { id: 'border', label: 'Legendary neon profile border', icon: 'ellipse-outline' },
    { id: 'sparks', label: '100 bonus Sparks (promo wallet)', icon: 'flash' },
    { id: 'ui', label: 'Premium cards, pills, buttons & search styling', icon: 'sparkles' },
    { id: 'motion', label: 'Subtle neon glow animations', icon: 'flash-outline' },
    { id: 'chip', label: 'Public visitor theme chip', icon: 'eye-outline' },
  ],
  swatches: ['#FF2D9A', '#00E7FF', '#8A2BE2', '#09051F', '#FF9B2F'],
  previewUser: {
    displayName: 'Luna Starling',
    handle: '@luna.after.dark',
    bio: 'Late-night edits, neon playlists, and retro moods.',
    tags: ['80s Vibes', 'Night Owl', 'Creator', 'Synthwave'],
  },
};

export const HEALTHCARE_HORROR_STORIES_THEME_PACK: ThemePackDefinition = {
  packKey: 'theme_pack_healthcare_horror_stories',
  themeKey: 'healthcare_horror_stories',
  name: 'Health Care Horror Stories',
  shortLabel: 'Hospital Horror',
  description:
    'A cinematic horror-hospital collectible plus 100 bonus Sparks — icy monitor glow, emergency crimson accents, haunted corridor banner, and a glowing medical monitor profile frame.',
  marketingSubtitle: 'Theme + banner + border + 100 Sparks — equip each independently in Customize.',
  unlockType: 'iap',
  catalogStatus: 'available',
  priceDisplay: '$4.99 Theme Pack',
  productIdIos: 'com.pulseverse.theme.healthcare_horror_stories.ios',
  productIdAndroid: 'com.pulseverse.theme.healthcare_horror_stories.android',
  bannerKey: 'healthcare_horror_stories_banner',
  bannerName: 'Haunted Hospital Corridor Banner',
  bannerDescription:
    'Dim ICU hallway atmosphere — cold cyan emergency glow, distant crimson alarm wash, and subtle ECG pulse light.',
  borderKey: 'healthcare_horror_stories_border',
  borderName: 'Medical Horror Monitor Frame',
  borderDescription:
    'A layered emergency pulse ring with cyan ECG arcs, surgical chrome, and restrained crimson warning accents.',
  profileAccentKey: 'healthcare_horror_stories_profile_accent',
  bonusSparks: THEME_PACK_BONUS_SPARKS,
  includedItems: [
    { id: 'theme', label: 'Health Care Horror Stories app & profile theme', icon: 'color-palette' },
    { id: 'banner', label: 'Cinematic haunted-hospital My Pulse banner', icon: 'image' },
    { id: 'border', label: 'Legendary medical monitor profile frame', icon: 'ellipse-outline' },
    { id: 'sparks', label: '100 bonus Sparks (promo wallet)', icon: 'flash' },
    { id: 'ui', label: 'Horror-glass cards, pills, buttons & search styling', icon: 'sparkles' },
    { id: 'motion', label: 'Subtle ECG glow & monitor pulse animations', icon: 'pulse-outline' },
    { id: 'chip', label: 'Public visitor theme chip', icon: 'eye-outline' },
  ],
  swatches: ['#42B892', '#2E8F6E', '#D81E3A', '#050806', '#121A14'],
  previewUser: {
    displayName: 'Nora Graves',
    handle: '@night.shift.files',
    bio: 'Night shift files. Empty halls. Monitors still beeping.',
    tags: ['Night Shift', 'ICU', 'Horror', 'Storyteller'],
  },
};

export const THEME_PACKS: readonly ThemePackDefinition[] = [
  RETRO_80S_THEME_PACK,
  HEALTHCARE_HORROR_STORIES_THEME_PACK,
];

export function getThemePack(packKey: ThemePackKey): ThemePackDefinition | undefined {
  return THEME_PACKS.find((p) => p.packKey === packKey);
}

export function getThemePackByThemeKey(
  themeKey: PremiumAppThemeKey,
): ThemePackDefinition | undefined {
  return THEME_PACKS.find((p) => p.themeKey === themeKey);
}

export function getThemePackByBannerKey(
  bannerKey: ThemePackBannerKey,
): ThemePackDefinition | undefined {
  return THEME_PACKS.find((p) => p.bannerKey === bannerKey);
}

export function getThemePackByBorderKey(
  borderKey: ThemePackBorderKey,
): ThemePackDefinition | undefined {
  return THEME_PACKS.find((p) => p.borderKey === borderKey);
}
