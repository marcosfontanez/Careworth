import { create } from 'zustand';
import {
  APP_THEMES,
  APP_THEMES_LIST,
  DEFAULT_APP_THEME_KEY,
  FREE_APP_THEMES,
  FREE_APP_THEME_KEYS,
  getAppThemeByKey,
  resolveAppThemeKey,
  type AppTheme,
  type AppThemeKey,
  type FreeAppThemeKey,
  type PremiumAppThemeKey,
} from '@/theme/appThemes';
import {
  canPersistThemeKeyToProfile,
  isAppThemeSelectable,
} from '@/lib/customization/themeEntitlements';
import {
  clearGlobalThemeLegacyKeys,
  clearStaffPreviewStorage,
  clearUserThemeCache,
  readUserThemeCache,
  resolveSavedThemeFromProfile,
  writeUserThemeCache,
} from '@/lib/customization/themeStorage';
import {
  STAFF_PREVIEW_INACTIVE,
  staffPreviewAffectsTheme,
  type StaffPreviewMode,
  type StaffPreviewState,
} from '@/lib/customization/staffPreviewTypes';
import { profilesService } from '@/services/supabase/profiles';
import { getThemePack } from '@/theme/themePacks';
import type { ThemePackBannerKey, ThemePackBorderKey, ThemePackKey } from '@/theme/themePacks';
import type { ProfileBannerKey } from '@/lib/customization/profileBanners';

type SetThemeResult = { remoteOk: boolean; pendingLocal?: boolean };

type SyncFromProfileOptions = {
  userId?: string | null;
};

type AppThemeState = {
  /** Authenticated user id bound to this store session (null when logged out). */
  sessionUserId: string | null;
  selectedThemeKey: FreeAppThemeKey;
  profileThemeKey: FreeAppThemeKey;
  /** Owned premium theme persisted on profile (server entitlement). */
  profilePremiumThemeKey: PremiumAppThemeKey | null;
  staffPreview: StaffPreviewState;
  currentTheme: AppTheme;
  hydrated: boolean;
  userSelectedLocally: boolean;
  hydrate: () => Promise<void>;
  bindUserSession: (userId: string | null) => Promise<void>;
  onLogout: (options?: { selectedBannerKey?: ProfileBannerKey | null }) => Promise<void>;
  reconcileCurrentTheme: () => void;
  syncFromProfile: (
    profileAppThemeKey: string | null | undefined,
    profilePublicThemeKey: string | null | undefined,
    options?: SyncFromProfileOptions,
  ) => void;
  setSelectedThemeKey: (
    key: FreeAppThemeKey,
    options?: { userId?: string | null; roleAdmin?: boolean },
  ) => Promise<SetThemeResult>;
  setPremiumThemeKey: (
    key: PremiumAppThemeKey,
    options?: { userId?: string | null; ownedPackKeys?: readonly ThemePackKey[]; roleAdmin?: boolean },
  ) => Promise<SetThemeResult>;
  applyStaffPreview: (
    mode: StaffPreviewMode,
    options?: { roleAdmin?: boolean; packKey?: ThemePackKey },
  ) => Promise<boolean>;
  clearStaffPreview: () => Promise<void>;
  setStaffPackBannerActive: (active: boolean) => Promise<void>;
};

function applyFreeThemeKey(key: FreeAppThemeKey) {
  const resolved = resolveAppThemeKey(key);
  return {
    selectedThemeKey: resolved,
    profileThemeKey: resolved,
  };
}

function profileThemeKeysLoaded(
  profileAppThemeKey: string | null | undefined,
  profilePublicThemeKey: string | null | undefined,
): boolean {
  return profileAppThemeKey !== undefined || profilePublicThemeKey !== undefined;
}

function resolveActiveTheme(
  freeKey: FreeAppThemeKey,
  staffPreview: StaffPreviewState,
  profilePremium: PremiumAppThemeKey | null,
): AppTheme {
  if (staffPreviewAffectsTheme(staffPreview) && staffPreview.themeKey) {
    return getAppThemeByKey(staffPreview.themeKey);
  }
  if (profilePremium) return getAppThemeByKey(profilePremium);
  return APP_THEMES[freeKey];
}

async function pushThemeKeysToProfile(userId: string, themeKey: AppThemeKey): Promise<boolean> {
  return profilesService.updateThemeKeys(userId, themeKey);
}

function buildStaffPreview(mode: StaffPreviewMode, packKey: ThemePackKey): StaffPreviewState {
  const pack = getThemePack(packKey);
  if (!pack) return STAFF_PREVIEW_INACTIVE;
  return {
    active: true,
    mode,
    themeKey: mode === 'banner_only' || mode === 'border_only' ? null : pack.themeKey,
    bannerKey: mode === 'theme_only' || mode === 'border_only' ? null : pack.bannerKey,
    borderKey: mode === 'theme_only' || mode === 'banner_only' ? null : pack.borderKey,
    usePackBanner: mode === 'full' || mode === 'banner_only',
  };
}

function staffPreviewLegacyCompat(state: AppThemeState) {
  return {
    staffPreviewThemeKey: staffPreviewAffectsTheme(state.staffPreview)
      ? state.staffPreview.themeKey
      : null,
    staffPreviewBannerKey: state.staffPreview.bannerKey,
    staffPreviewBorderKey: state.staffPreview.borderKey,
    staffUsePackBanner: state.staffPreview.usePackBanner,
  };
}

function reconcileCurrentThemeState(state: AppThemeState): Pick<AppThemeState, 'currentTheme'> {
  return {
    currentTheme: resolveActiveTheme(
      state.selectedThemeKey,
      state.staffPreview,
      state.profilePremiumThemeKey,
    ),
  };
}

export const useAppThemeStore = create<AppThemeState>((set, get) => ({
  sessionUserId: null,
  selectedThemeKey: DEFAULT_APP_THEME_KEY,
  profileThemeKey: DEFAULT_APP_THEME_KEY,
  profilePremiumThemeKey: null,
  staffPreview: STAFF_PREVIEW_INACTIVE,
  currentTheme: APP_THEMES[DEFAULT_APP_THEME_KEY],
  hydrated: false,
  userSelectedLocally: false,

  hydrate: async () => {
    await clearStaffPreviewStorage();
    set({
      ...applyFreeThemeKey(DEFAULT_APP_THEME_KEY),
      profilePremiumThemeKey: null,
      staffPreview: STAFF_PREVIEW_INACTIVE,
      currentTheme: APP_THEMES[DEFAULT_APP_THEME_KEY],
      hydrated: true,
      userSelectedLocally: false,
      sessionUserId: null,
    });
  },

  bindUserSession: async (userId) => {
    const trimmed = userId?.trim() ?? '';
    if (!trimmed) {
      await get().onLogout();
      return;
    }
    const prevUserId = get().sessionUserId;
    if (prevUserId && prevUserId !== trimmed) {
      await clearStaffPreviewStorage();
      set({ staffPreview: STAFF_PREVIEW_INACTIVE });
    }
    const cache = await readUserThemeCache(trimmed);
    set({
      sessionUserId: trimmed,
      ...applyFreeThemeKey(cache.appThemeKey),
      profileThemeKey: cache.profileThemeKey,
      profilePremiumThemeKey: cache.premiumThemeKey,
      userSelectedLocally: cache.userSelectedLocally,
      staffPreview: STAFF_PREVIEW_INACTIVE,
      ...reconcileCurrentThemeState({
        ...get(),
        sessionUserId: trimmed,
        ...applyFreeThemeKey(cache.appThemeKey),
        profileThemeKey: cache.profileThemeKey,
        profilePremiumThemeKey: cache.premiumThemeKey,
        userSelectedLocally: cache.userSelectedLocally,
        staffPreview: STAFF_PREVIEW_INACTIVE,
      }),
    });
    get().reconcileCurrentTheme();
  },

  reconcileCurrentTheme: () => {
    const state = get();
    const next = reconcileCurrentThemeState(state);
    if (state.currentTheme.key !== next.currentTheme.key) {
      set(next);
    }
  },

  onLogout: async (options) => {
    const state = get();
    const { sessionUserId, selectedThemeKey, profileThemeKey, profilePremiumThemeKey, userSelectedLocally } =
      state;
    if (sessionUserId) {
      const existing = await readUserThemeCache(sessionUserId);
      await writeUserThemeCache(sessionUserId, {
        appThemeKey: selectedThemeKey,
        profileThemeKey,
        premiumThemeKey: profilePremiumThemeKey ?? existing.premiumThemeKey,
        userSelectedLocally: userSelectedLocally || existing.userSelectedLocally,
        selectedBannerKey: options?.selectedBannerKey ?? existing.selectedBannerKey,
      });
    }
    await Promise.all([clearStaffPreviewStorage(), clearGlobalThemeLegacyKeys()]);
    set({
      sessionUserId: null,
      ...applyFreeThemeKey(DEFAULT_APP_THEME_KEY),
      profilePremiumThemeKey: null,
      staffPreview: STAFF_PREVIEW_INACTIVE,
      userSelectedLocally: false,
      currentTheme: APP_THEMES[DEFAULT_APP_THEME_KEY],
    });
  },

  syncFromProfile: (profileAppThemeKey, profilePublicThemeKey, options) => {
    const state = get();
    const userId = options?.userId?.trim() ?? state.sessionUserId;
    if (!userId) return;
    if (!profileThemeKeysLoaded(profileAppThemeKey, profilePublicThemeKey)) return;

    const saved = resolveSavedThemeFromProfile(profileAppThemeKey, profilePublicThemeKey);
    const { selectedThemeKey, profileThemeKey, userSelectedLocally, staffPreview, profilePremiumThemeKey } =
      state;

    /** Device equip wins over a stale server row (e.g. switched Retro → Horror, cloud write lagged). */
    const preferLocalPremium =
      userSelectedLocally &&
      profilePremiumThemeKey != null &&
      saved.premiumKey != null &&
      saved.premiumKey !== profilePremiumThemeKey;

    const nextPremium = preferLocalPremium
      ? profilePremiumThemeKey
      : saved.premiumKey ?? profilePremiumThemeKey;
    const keptLocalPremium = saved.premiumKey == null && profilePremiumThemeKey != null;
    const preferLocalFree = userSelectedLocally && saved.premiumKey == null && !keptLocalPremium;
    const resolvedApp = preferLocalFree ? selectedThemeKey : saved.freeAppKey;
    const resolvedPublic = preferLocalFree ? profileThemeKey : saved.freeProfileKey;
    const nextUserSelected =
      userSelectedLocally || keptLocalPremium || saved.premiumKey != null;

    const nextState: AppThemeState = {
      ...state,
      ...applyFreeThemeKey(resolvedApp),
      profileThemeKey: resolvedPublic,
      profilePremiumThemeKey: nextPremium,
      userSelectedLocally: nextUserSelected,
      ...staffPreviewLegacyCompat(state),
    };

    set({
      ...applyFreeThemeKey(resolvedApp),
      profileThemeKey: resolvedPublic,
      profilePremiumThemeKey: nextPremium,
      userSelectedLocally: nextUserSelected,
      ...reconcileCurrentThemeState(nextState),
      ...staffPreviewLegacyCompat(state),
    });

    void writeUserThemeCache(userId, {
      appThemeKey: resolvedApp,
      profileThemeKey: resolvedPublic,
      premiumThemeKey: nextPremium,
      userSelectedLocally: nextUserSelected,
    });
  },

  setSelectedThemeKey: async (key, options) => {
    const ctx = { roleAdmin: options?.roleAdmin === true };
    if (!isAppThemeSelectable(key, ctx)) return { remoteOk: false };
    const resolved = resolveAppThemeKey(key);
    if (!FREE_APP_THEME_KEYS.includes(resolved)) return { remoteOk: false };

    const userId = options?.userId?.trim() ?? get().sessionUserId;
    set({
      ...applyFreeThemeKey(resolved),
      profilePremiumThemeKey: null,
      staffPreview: STAFF_PREVIEW_INACTIVE,
      userSelectedLocally: true,
      currentTheme: APP_THEMES[resolved],
    });

    if (userId) {
      await writeUserThemeCache(userId, {
        appThemeKey: resolved,
        profileThemeKey: resolved,
        premiumThemeKey: null,
        userSelectedLocally: true,
      });
    }

    if (!userId) return { remoteOk: true };

    const remoteOk = await pushThemeKeysToProfile(userId, resolved);
    return { remoteOk, pendingLocal: !remoteOk };
  },

  setPremiumThemeKey: async (key, options) => {
    const ctx = {
      roleAdmin: options?.roleAdmin === true,
      ownedPackKeys: options?.ownedPackKeys,
    };
    if (!isAppThemeSelectable(key, ctx)) return { remoteOk: false };

    const userId = options?.userId?.trim() ?? get().sessionUserId;
    const canPersist = userId ? canPersistThemeKeyToProfile(key, ctx) : false;

    set({
      profilePremiumThemeKey: key,
      staffPreview: STAFF_PREVIEW_INACTIVE,
      currentTheme: getAppThemeByKey(key),
      userSelectedLocally: true,
    });

    if (userId) {
      await writeUserThemeCache(userId, {
        appThemeKey: get().selectedThemeKey,
        profileThemeKey: get().profileThemeKey,
        premiumThemeKey: key,
        userSelectedLocally: true,
      });
    }

    if (!userId) {
      return { remoteOk: false, pendingLocal: true };
    }

    if (!canPersist) {
      return { remoteOk: false, pendingLocal: true };
    }

    const remoteOk = await pushThemeKeysToProfile(userId, key);
    if (!remoteOk) {
      return { remoteOk: false, pendingLocal: true };
    }
    return { remoteOk: true };
  },

  applyStaffPreview: async (mode, options) => {
    if (options?.roleAdmin !== true) return false;
    const packKey = options?.packKey ?? 'theme_pack_retro_80s';
    const preview = buildStaffPreview(mode, packKey);
    if (!preview.active) return false;
    const { selectedThemeKey, profilePremiumThemeKey } = get();
    set({
      staffPreview: preview,
      currentTheme: resolveActiveTheme(selectedThemeKey, preview, profilePremiumThemeKey),
    });
    return true;
  },

  clearStaffPreview: async () => {
    const { selectedThemeKey, profilePremiumThemeKey } = get();
    set({
      staffPreview: STAFF_PREVIEW_INACTIVE,
      currentTheme: resolveActiveTheme(selectedThemeKey, STAFF_PREVIEW_INACTIVE, profilePremiumThemeKey),
    });
    await clearStaffPreviewStorage();
  },

  setStaffPackBannerActive: async (active) => {
    const { staffPreview } = get();
    if (!staffPreview.active || !staffPreview.bannerKey) return;
    const next: StaffPreviewState = { ...staffPreview, usePackBanner: active };
    set({ staffPreview: next });
  },
}));

/** Back-compat selectors for hooks — derived from staffPreview blob. */
export function selectStaffPreviewThemeKey(s: AppThemeState): PremiumAppThemeKey | null {
  return staffPreviewAffectsTheme(s.staffPreview) ? s.staffPreview.themeKey : null;
}

export function selectStaffPreviewBannerKey(s: AppThemeState): ThemePackBannerKey | null {
  return s.staffPreview.bannerKey;
}

export function selectStaffPreviewBorderKey(s: AppThemeState): ThemePackBorderKey | null {
  return s.staffPreview.borderKey;
}

export function selectStaffUsePackBanner(s: AppThemeState): boolean {
  return s.staffPreview.usePackBanner;
}

export function selectStaffPreviewActive(s: AppThemeState): boolean {
  return s.staffPreview.active;
}

export function selectStaffPreviewMode(s: AppThemeState): StaffPreviewMode | null {
  return s.staffPreview.active ? s.staffPreview.mode : null;
}

export const appThemeStoreApi = {
  getCurrentTheme: () => useAppThemeStore.getState().currentTheme,
  availableThemes: APP_THEMES_LIST,
  freeThemes: FREE_APP_THEMES,
};
