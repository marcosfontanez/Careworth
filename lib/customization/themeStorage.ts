import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProfileBannerKey } from '@/lib/customization/profileBanners';
import {
  DEFAULT_APP_THEME_KEY,
  resolveAppThemeKey,
  resolvePersistedThemeKey,
  type AppThemeKey,
  type FreeAppThemeKey,
  type PremiumAppThemeKey,
} from '@/theme/appThemes';

/** Last authenticated user id — prevents cross-user theme cache bleed. */
export const STORAGE_LAST_THEME_USER_ID = 'pulseverse_theme_cache_user_id';

const LEGACY_APP_KEY = 'pulseverse_app_theme_key';
const LEGACY_PROFILE_KEY = 'pulseverse_profile_theme_key';
const LEGACY_PREMIUM_KEY = 'pulseverse_profile_premium_theme_key';
const LEGACY_USER_SELECTED = 'pulseverse_app_theme_user_selected';

const STAFF_PACK_PREVIEW_KEY = 'pulseverse_staff_pack_preview_v2';
const STAFF_PREVIEW_LEGACY_KEY = 'pulseverse_staff_theme_preview_key';
const STAFF_USE_PACK_BANNER_KEY = 'pulseverse_staff_use_pack_banner';

function scopedAppKey(userId: string): string {
  return `pulseverse_app_theme_key:${userId}`;
}

function scopedProfileKey(userId: string): string {
  return `pulseverse_profile_theme_key:${userId}`;
}

function scopedPremiumKey(userId: string): string {
  return `pulseverse_profile_premium_theme_key:${userId}`;
}

function scopedUserSelectedKey(userId: string): string {
  return `pulseverse_app_theme_user_selected:${userId}`;
}

function scopedBannerKey(userId: string): string {
  return `pulseverse_selected_banner_key:${userId}`;
}

const LEGACY_BANNER_KEY = 'pulseverse_selected_banner_key';

export type UserThemeCache = {
  appThemeKey: FreeAppThemeKey;
  profileThemeKey: FreeAppThemeKey;
  premiumThemeKey: PremiumAppThemeKey | null;
  userSelectedLocally: boolean;
  selectedBannerKey: ProfileBannerKey | null;
};

function sanitizeBannerKey(raw: string | null | undefined): ProfileBannerKey | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (trimmed === 'retro_80s_banner' || trimmed === 'theme_gradient') return trimmed;
  if (trimmed === 'healthcare_horror_stories_banner') return trimmed;
  return null;
}

function sanitizePremium(raw: string | null | undefined): PremiumAppThemeKey | null {
  if (raw === 'retro_80s') return 'retro_80s';
  if (raw === 'healthcare_horror_stories') return 'healthcare_horror_stories';
  return null;
}

/** Read user-scoped theme cache; migrates legacy global keys once when userId matches. */
export async function readUserThemeCache(userId: string): Promise<UserThemeCache> {
  const [
    lastUserId,
    scopedApp,
    scopedProfile,
    scopedPremium,
    scopedSelected,
    scopedBanner,
    legacyApp,
    legacyProfile,
    legacyPremium,
    legacySelected,
    legacyBanner,
  ] = await Promise.all([
    AsyncStorage.getItem(STORAGE_LAST_THEME_USER_ID),
    AsyncStorage.getItem(scopedAppKey(userId)),
    AsyncStorage.getItem(scopedProfileKey(userId)),
    AsyncStorage.getItem(scopedPremiumKey(userId)),
    AsyncStorage.getItem(scopedUserSelectedKey(userId)),
    AsyncStorage.getItem(scopedBannerKey(userId)),
    AsyncStorage.getItem(LEGACY_APP_KEY),
    AsyncStorage.getItem(LEGACY_PROFILE_KEY),
    AsyncStorage.getItem(LEGACY_PREMIUM_KEY),
    AsyncStorage.getItem(LEGACY_USER_SELECTED),
    AsyncStorage.getItem(LEGACY_BANNER_KEY),
  ]);

  const migrateLegacy = lastUserId === userId || (!lastUserId && legacyApp);
  const appRaw = scopedApp ?? (migrateLegacy ? legacyApp : null);
  const profileRaw = scopedProfile ?? (migrateLegacy ? legacyProfile ?? legacyApp : null);
  const premiumRaw = scopedPremium ?? (migrateLegacy ? legacyPremium : null);
  const selectedRaw = scopedSelected ?? (migrateLegacy ? legacySelected : null);
  const bannerRaw = scopedBanner ?? (migrateLegacy ? legacyBanner : null);

  const premiumThemeKey = sanitizePremium(premiumRaw);
  return {
    appThemeKey: resolveAppThemeKey(appRaw),
    profileThemeKey: resolveAppThemeKey(profileRaw ?? appRaw),
    premiumThemeKey,
    selectedBannerKey: sanitizeBannerKey(bannerRaw),
    // Premium or explicit banner in cache implies an explicit local equip.
    userSelectedLocally:
      selectedRaw === '1' || premiumThemeKey != null || sanitizeBannerKey(bannerRaw) != null,
  };
}

export async function writeUserThemeCache(
  userId: string,
  patch: Partial<UserThemeCache>,
): Promise<void> {
  const current = await readUserThemeCache(userId);
  const next: UserThemeCache = { ...current, ...patch };
  const pairs: [string, string][] = [
    [STORAGE_LAST_THEME_USER_ID, userId],
    [scopedAppKey(userId), next.appThemeKey],
    [scopedProfileKey(userId), next.profileThemeKey],
    [scopedUserSelectedKey(userId), next.userSelectedLocally ? '1' : '0'],
  ];
  if (next.premiumThemeKey) {
    pairs.push([scopedPremiumKey(userId), next.premiumThemeKey]);
  } else {
    await AsyncStorage.removeItem(scopedPremiumKey(userId)).catch(() => {});
  }
  if (next.selectedBannerKey) {
    pairs.push([scopedBannerKey(userId), next.selectedBannerKey]);
  } else {
    await AsyncStorage.removeItem(scopedBannerKey(userId)).catch(() => {});
  }
  await AsyncStorage.multiSet(pairs).catch(() => {});
}

export async function clearUserThemeCache(userId: string): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(scopedAppKey(userId)),
    AsyncStorage.removeItem(scopedProfileKey(userId)),
    AsyncStorage.removeItem(scopedPremiumKey(userId)),
    AsyncStorage.removeItem(scopedUserSelectedKey(userId)),
    AsyncStorage.removeItem(scopedBannerKey(userId)),
  ]).catch(() => {});
}

export async function clearStaffPreviewStorage(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(STAFF_PACK_PREVIEW_KEY),
    AsyncStorage.removeItem(STAFF_PREVIEW_LEGACY_KEY),
    AsyncStorage.removeItem(STAFF_USE_PACK_BANNER_KEY),
  ]).catch(() => {});
}

export async function clearGlobalThemeLegacyKeys(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(LEGACY_APP_KEY),
    AsyncStorage.removeItem(LEGACY_PROFILE_KEY),
    AsyncStorage.removeItem(LEGACY_PREMIUM_KEY),
    AsyncStorage.removeItem(LEGACY_USER_SELECTED),
    AsyncStorage.removeItem(LEGACY_BANNER_KEY),
  ]).catch(() => {});
}

export function resolveSavedThemeFromProfile(
  profileAppThemeKey: string | null | undefined,
  profilePublicThemeKey: string | null | undefined,
): {
  freeAppKey: FreeAppThemeKey;
  freeProfileKey: FreeAppThemeKey;
  premiumKey: PremiumAppThemeKey | null;
} {
  const premiumApp = sanitizePremium(profileAppThemeKey ?? null);
  const premiumPublic = sanitizePremium(profilePublicThemeKey ?? null);
  const premiumKey = premiumApp ?? premiumPublic;
  const freeAppKey = resolveAppThemeKey(profileAppThemeKey);
  const freeProfileKey = resolveAppThemeKey(profilePublicThemeKey ?? profileAppThemeKey);
  return { freeAppKey, freeProfileKey, premiumKey };
}

export function resolvePersistedThemeKeySafe(raw: string | null | undefined): AppThemeKey {
  return resolvePersistedThemeKey(raw);
}

export { DEFAULT_APP_THEME_KEY };
