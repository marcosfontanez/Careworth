import {
  ALL_APP_THEME_KEYS,
  FREE_APP_THEME_KEYS,
  type AppThemeKey,
  type FreeAppThemeKey,
  type PremiumAppThemeKey,
} from '@/theme/appThemes';
import {
  getThemePackByThemeKey,
  type ThemePackKey,
} from '@/theme/themePacks';
import type { ProfileBannerKey } from '@/lib/customization/profileBanners';
import type { PremiumPackBorderKey } from '@/lib/customization/premiumPackBorders';

export type ThemeEntitlementContext = {
  /** Server-synced owned pack keys (from user_theme_pack_entitlements). */
  ownedPackKeys?: readonly ThemePackKey[];
  /** Staff admin — used for admin grant RPC / UI affordances only (not fake ownership). */
  roleAdmin?: boolean;
};

export function isThemePackOwned(
  packKey: ThemePackKey,
  context: ThemeEntitlementContext = {},
): boolean {
  return context.ownedPackKeys?.includes(packKey) === true;
}

export function isPremiumBannerOwned(
  bannerKey: ProfileBannerKey,
  context: ThemeEntitlementContext = {},
): boolean {
  if (bannerKey === 'theme_gradient') return true;
  if (bannerKey === 'retro_80s_banner') {
    return isThemePackOwned('theme_pack_retro_80s', context);
  }
  if (bannerKey === 'healthcare_horror_stories_banner') {
    return isThemePackOwned('theme_pack_healthcare_horror_stories', context);
  }
  if (context.roleAdmin === true) return true;
  return false;
}

export function isPremiumPackBorderOwned(
  borderKey: PremiumPackBorderKey,
  context: ThemeEntitlementContext = {},
): boolean {
  if (borderKey === 'retro_80s_border') {
    return isThemePackOwned('theme_pack_retro_80s', context);
  }
  if (borderKey === 'healthcare_horror_stories_border') {
    return isThemePackOwned('theme_pack_healthcare_horror_stories', context);
  }
  if (context.roleAdmin === true) return true;
  return false;
}

export function isPremiumThemeKey(key: AppThemeKey): key is PremiumAppThemeKey {
  return key === 'retro_80s' || key === 'healthcare_horror_stories';
}

/** Whether the user may apply this theme in the app UI. */
export function isAppThemeSelectable(
  key: AppThemeKey,
  context: ThemeEntitlementContext = {},
): boolean {
  if (FREE_APP_THEME_KEYS.includes(key as FreeAppThemeKey)) {
    return true;
  }
  if (!ALL_APP_THEME_KEYS.includes(key)) return false;
  const pack = getThemePackByThemeKey(key as PremiumAppThemeKey);
  if (!pack) return false;
  return isThemePackOwned(pack.packKey, context);
}

/** DB columns accept free keys always; premium keys require pack ownership (server trigger). */
export function canPersistThemeKeyToProfile(
  key: AppThemeKey,
  context: ThemeEntitlementContext = {},
): boolean {
  if (FREE_APP_THEME_KEYS.includes(key as FreeAppThemeKey)) return true;
  if (isPremiumThemeKey(key)) {
    const pack = getThemePackByThemeKey(key);
    return pack ? isThemePackOwned(pack.packKey, context) : false;
  }
  return false;
}

/** @deprecated Use canPersistThemeKeyToProfile — kept for callers expecting free-only guard. */
export function canPersistThemeKey(raw: string | null | undefined): raw is FreeAppThemeKey {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed.length > 0 && FREE_APP_THEME_KEYS.includes(trimmed as FreeAppThemeKey);
}
