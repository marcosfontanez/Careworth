import { useAppThemeStore, selectStaffPreviewActive, selectStaffPreviewBannerKey, selectStaffPreviewBorderKey, selectStaffPreviewMode, selectStaffPreviewThemeKey, selectStaffUsePackBanner } from '@/store/useAppThemeStore';
import {
  APP_THEMES_LIST,
  FREE_APP_THEMES,
  PREMIUM_APP_THEMES_LIST,
  type AppTheme,
  type AppThemeKey,
  type FreeAppThemeKey,
  type PremiumAppThemeKey,
} from '@/theme/appThemes';
import { THEME_PACKS } from '@/theme/themePacks';
import type { StaffPreviewMode } from '@/lib/customization/staffPreviewTypes';

export function useAppTheme() {
  const selectedThemeKey = useAppThemeStore((s) => s.selectedThemeKey);
  const profileThemeKey = useAppThemeStore((s) => s.profileThemeKey);
  const staffPreviewThemeKey = useAppThemeStore(selectStaffPreviewThemeKey);
  const staffPreviewBannerKey = useAppThemeStore(selectStaffPreviewBannerKey);
  const staffPreviewBorderKey = useAppThemeStore(selectStaffPreviewBorderKey);
  const staffUsePackBanner = useAppThemeStore(selectStaffUsePackBanner);
  const staffPreviewActive = useAppThemeStore(selectStaffPreviewActive);
  const staffPreviewMode = useAppThemeStore(selectStaffPreviewMode);
  const currentTheme = useAppThemeStore((s) => s.currentTheme);
  const hydrated = useAppThemeStore((s) => s.hydrated);
  const sessionUserId = useAppThemeStore((s) => s.sessionUserId);
  const staffPreview = useAppThemeStore((s) => s.staffPreview);
  const setSelectedThemeKey = useAppThemeStore((s) => s.setSelectedThemeKey);
  const setPremiumThemeKey = useAppThemeStore((s) => s.setPremiumThemeKey);
  const profilePremiumThemeKey = useAppThemeStore((s) => s.profilePremiumThemeKey);
  const applyStaffPreview = useAppThemeStore((s) => s.applyStaffPreview);
  const clearStaffPreview = useAppThemeStore((s) => s.clearStaffPreview);
  const setStaffPackBannerActive = useAppThemeStore((s) => s.setStaffPackBannerActive);

  return {
    currentTheme,
    selectedThemeKey,
    profileThemeKey,
    staffPreviewThemeKey,
    staffPreviewBannerKey,
    staffPreviewBorderKey,
    staffUsePackBanner,
    staffPreviewActive,
    staffPreviewMode,
    staffPreview,
    profilePremiumThemeKey,
    sessionUserId,
    setSelectedThemeKey,
    setPremiumThemeKey,
    applyStaffPreview,
    clearStaffPreview,
    /** @deprecated use applyStaffPreview */
    applyStaffThemePreview: (key: PremiumAppThemeKey, options?: { roleAdmin?: boolean }) =>
      useAppThemeStore.getState().applyStaffPreview('full', options),
    /** @deprecated use clearStaffPreview */
    clearStaffThemePreview: clearStaffPreview,
    setStaffPackBannerActive,
    availableThemes: APP_THEMES_LIST,
    freeThemes: FREE_APP_THEMES,
    premiumThemes: PREMIUM_APP_THEMES_LIST,
    themePacks: THEME_PACKS,
    hydrated,
  };
}

export type { AppTheme, AppThemeKey, FreeAppThemeKey, PremiumAppThemeKey, StaffPreviewMode };
