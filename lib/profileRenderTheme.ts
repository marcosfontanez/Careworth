import type { UserProfile } from '@/types';
import {
  DEFAULT_APP_THEME_KEY,
  FREE_APP_THEME_KEYS,
  resolveAppThemeKey,
  resolvePersistedThemeKey,
  type AppThemeKey,
  type FreeAppThemeKey,
  type PremiumAppThemeKey,
} from '@/theme/appThemes';
import { isPremiumBannerOwned } from '@/lib/customization/themeEntitlements';
import type { ThemeEntitlementContext } from '@/lib/customization/themeEntitlements';

export type ProfileRenderThemeContext = {
  isOwner: boolean;
  viewerSelectedThemeKey?: FreeAppThemeKey;
  /** Staff admin local premium preview on own My Pulse (device-only). */
  staffPreviewThemeKey?: PremiumAppThemeKey | null;
  entitlementContext?: ThemeEntitlementContext;
};

function isValidFreeThemeKey(raw: string | null | undefined): raw is FreeAppThemeKey {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed.length > 0 && FREE_APP_THEME_KEYS.includes(trimmed as FreeAppThemeKey);
}

export function resolveProfileRenderThemeKey(
  profile: Pick<UserProfile, 'profileThemeKey' | 'appThemeKey'> | null | undefined,
  viewerContext: ProfileRenderThemeContext,
): AppThemeKey {
  if (viewerContext.isOwner) {
    if (viewerContext.staffPreviewThemeKey) {
      return viewerContext.staffPreviewThemeKey;
    }
    const appPremium = resolvePersistedThemeKey(profile?.appThemeKey);
    if (appPremium === 'retro_80s' || appPremium === 'healthcare_horror_stories') return appPremium;
    const publicPremium = resolvePersistedThemeKey(profile?.profileThemeKey);
    if (publicPremium === 'retro_80s' || publicPremium === 'healthcare_horror_stories') {
      return publicPremium;
    }
    const ownerKey =
      profile?.profileThemeKey ??
      viewerContext.viewerSelectedThemeKey ??
      profile?.appThemeKey;
    return resolvePersistedThemeKey(ownerKey);
  }

  const appPremium = resolvePersistedThemeKey(profile?.appThemeKey);
  if (appPremium === 'retro_80s' || appPremium === 'healthcare_horror_stories') return appPremium;
  const profilePremium = resolvePersistedThemeKey(profile?.profileThemeKey);
  if (profilePremium === 'retro_80s' || profilePremium === 'healthcare_horror_stories') {
    return profilePremium;
  }

  const publicKey = profile?.profileThemeKey ?? profile?.appThemeKey;
  const resolved = resolvePersistedThemeKey(publicKey);
  if (isValidFreeThemeKey(resolved)) {
    return resolved;
  }
  return DEFAULT_APP_THEME_KEY;
}

export function resolveProfileBannerEntitled(
  profile: Pick<UserProfile, 'selectedBannerKey'> | null | undefined,
  context: ThemeEntitlementContext = {},
): boolean {
  const key = profile?.selectedBannerKey;
  if (!key) return false;
  return isPremiumBannerOwned(key, context);
}
