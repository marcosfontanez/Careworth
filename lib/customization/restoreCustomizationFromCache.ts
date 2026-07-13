import type { ProfileBannerKey } from '@/lib/customization/profileBanners';
import {
  isThemePackProfileBannerKey,
  PROFILE_BANNER_THEME_GRADIENT_KEY,
} from '@/lib/customization/profileBanners';
import { readUserThemeCache, writeUserThemeCache } from '@/lib/customization/themeStorage';
import { profilesService } from '@/services/supabase/profiles';
import { getAppThemeByKey, type PremiumAppThemeKey } from '@/theme/appThemes';
import { useAppThemeStore } from '@/store/useAppThemeStore';
import type { UserProfile } from '@/types';

function profileHasPremiumTheme(profile: UserProfile, key: PremiumAppThemeKey): boolean {
  return profile.appThemeKey === key || profile.profileThemeKey === key;
}

function isPackProfileBannerKey(key: ProfileBannerKey): boolean {
  return isThemePackProfileBannerKey(key);
}

/**
 * After login, restore pack banner selection when the server profile row is stale
 * but this device has a newer cached equip (common when cloud write failed once).
 */
export async function restoreBannerFromCacheIfNeeded(
  userId: string,
  profile: UserProfile,
  applyProfilePatch: (patch: Partial<UserProfile>) => void,
): Promise<void> {
  const cache = await readUserThemeCache(userId);
  const cached = cache.selectedBannerKey;
  if (!cached) return;

  const current = profile.selectedBannerKey ?? null;
  if (current === cached) return;

  const shouldRestorePackBanner =
    isPackProfileBannerKey(cached) &&
    (current == null ||
      current === PROFILE_BANNER_THEME_GRADIENT_KEY ||
      (isPackProfileBannerKey(current) && current !== cached));

  const shouldRestoreGradient =
    cached === PROFILE_BANNER_THEME_GRADIENT_KEY && current == null;

  if (!shouldRestorePackBanner && !shouldRestoreGradient) return;

  applyProfilePatch({ selectedBannerKey: cached });

  const ok = await profilesService.updateSelectedBannerKey(userId, cached);
  if (ok) {
    await writeUserThemeCache(userId, { selectedBannerKey: cached });
  }
}

async function restorePremiumThemeFromCacheIfNeeded(
  userId: string,
  profile: UserProfile,
  applyProfilePatch: (patch: Partial<UserProfile>) => void,
): Promise<void> {
  const cache = await readUserThemeCache(userId);
  const cachedPremium = cache.premiumThemeKey;
  if (!cachedPremium) return;

  const store = useAppThemeStore.getState();
  if (profileHasPremiumTheme(profile, cachedPremium)) {
    if (store.profilePremiumThemeKey !== cachedPremium || store.currentTheme.key !== cachedPremium) {
      useAppThemeStore.setState({
        profilePremiumThemeKey: cachedPremium,
        userSelectedLocally: true,
        currentTheme: getAppThemeByKey(cachedPremium),
      });
    }
    return;
  }

  useAppThemeStore.setState({
    profilePremiumThemeKey: cachedPremium,
    userSelectedLocally: true,
    currentTheme: getAppThemeByKey(cachedPremium),
  });
  applyProfilePatch({
    appThemeKey: cachedPremium,
    profileThemeKey: cachedPremium,
  });

  const ok = await profilesService.updateThemeKeys(userId, cachedPremium);
  if (ok) {
    await writeUserThemeCache(userId, {
      premiumThemeKey: cachedPremium,
      userSelectedLocally: true,
    });
  }
}

/** Reconcile theme + banner after auth profile hydrate. */
export async function restoreCustomizationFromCacheAfterLogin(
  userId: string,
  profile: UserProfile,
  applyProfilePatch: (patch: Partial<UserProfile>) => void,
): Promise<void> {
  await restorePremiumThemeFromCacheIfNeeded(userId, profile, applyProfilePatch);
  await restoreBannerFromCacheIfNeeded(userId, profile, applyProfilePatch);
  useAppThemeStore.getState().reconcileCurrentTheme();
}

export async function persistBannerSelectionToCache(
  userId: string,
  bannerKey: ProfileBannerKey | null,
): Promise<void> {
  await writeUserThemeCache(userId, { selectedBannerKey: bannerKey });
}
