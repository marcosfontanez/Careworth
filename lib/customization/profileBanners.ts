import type { ThemePackBannerKey } from '@/theme/themePacks';
import {
  getPremiumBannerCatalogEntry,
  PREMIUM_BANNER_CATALOG,
  type PremiumBannerCatalogEntry,
} from '@/lib/customization/packAssetCatalog';
import { staffPreviewAffectsBanner } from '@/lib/customization/staffPreviewTypes';
import type { StaffPreviewState } from '@/lib/customization/staffPreviewTypes';

/** Persisted `profiles.selected_banner_key` for pack catalog banners. */
export type ThemePackProfileBannerKey = ThemePackBannerKey;

/** All persisted banner selection keys (catalog + explicit theme gradient). */
export type ProfileBannerKey = ThemePackProfileBannerKey | 'theme_gradient';

export const PROFILE_BANNER_THEME_GRADIENT_KEY = 'theme_gradient' as const;

export type ProfileBannerDefinition = PremiumBannerCatalogEntry;

export const PROFILE_BANNERS: Record<ThemePackProfileBannerKey, ProfileBannerDefinition> =
  PREMIUM_BANNER_CATALOG;

export type ProfileBannerResolution =
  | { source: 'upload'; url: string }
  | { source: 'catalog'; bannerKey: ThemePackProfileBannerKey }
  | { source: 'theme_gradient' };

export type ResolveProfileBannerInput = {
  bannerUrl?: string | null;
  /** Persisted banner selection (`profiles.selected_banner_key`). */
  equippedBannerKey?: ProfileBannerKey | null;
  /** Whether the viewer owns the equipped catalog banner. */
  bannerEntitled?: boolean;
  /** Staff-only local pack preview — owner device only. */
  staffPreview?: StaffPreviewState | null;
  isOwner: boolean;
};

/**
 * Priority: staff pack preview → entitled catalog key → explicit theme gradient → custom upload → theme gradient default.
 * Custom uploads stay in `banner_url` when a pack banner is active; `theme_gradient` overrides upload for display.
 */
export function resolveProfileBanner(input: ResolveProfileBannerInput): ProfileBannerResolution {
  if (input.isOwner && input.staffPreview && staffPreviewAffectsBanner(input.staffPreview)) {
    return { source: 'catalog', bannerKey: input.staffPreview.bannerKey! };
  }

  if (input.equippedBannerKey === PROFILE_BANNER_THEME_GRADIENT_KEY) {
    return { source: 'theme_gradient' };
  }

  if (input.equippedBannerKey && isThemePackProfileBannerKey(input.equippedBannerKey)) {
    return { source: 'catalog', bannerKey: input.equippedBannerKey };
  }

  if (input.equippedBannerKey && input.bannerEntitled !== false) {
    return { source: 'catalog', bannerKey: input.equippedBannerKey as ThemePackProfileBannerKey };
  }

  const upload = typeof input.bannerUrl === 'string' ? input.bannerUrl.trim() : '';
  if (upload.length > 0) {
    return { source: 'upload', url: upload };
  }

  return { source: 'theme_gradient' };
}

export function getProfileBannerDefinition(key: ThemePackProfileBannerKey): ProfileBannerDefinition {
  return getPremiumBannerCatalogEntry(key);
}

export function isThemePackProfileBannerKey(key: ProfileBannerKey): key is ThemePackProfileBannerKey {
  return key !== PROFILE_BANNER_THEME_GRADIENT_KEY;
}
