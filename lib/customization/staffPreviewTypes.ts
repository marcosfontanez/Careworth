import type { PremiumAppThemeKey } from '@/theme/appThemes';
import type { ThemePackBannerKey, ThemePackBorderKey } from '@/theme/themePacks';

/** Device-local staff preview — never written to Supabase. */
export type StaffPreviewMode = 'full' | 'theme_only' | 'banner_only' | 'border_only';

export type StaffPreviewState = {
  active: boolean;
  mode: StaffPreviewMode;
  themeKey: PremiumAppThemeKey | null;
  bannerKey: ThemePackBannerKey | null;
  borderKey: ThemePackBorderKey | null;
  /** When previewing banner, whether pack banner wins over custom upload. */
  usePackBanner: boolean;
};

export const STAFF_PREVIEW_INACTIVE: StaffPreviewState = {
  active: false,
  mode: 'full',
  themeKey: null,
  bannerKey: null,
  borderKey: null,
  usePackBanner: false,
};

export function staffPreviewAffectsTheme(state: StaffPreviewState): boolean {
  return state.active && (state.mode === 'full' || state.mode === 'theme_only') && Boolean(state.themeKey);
}

export function staffPreviewAffectsBanner(state: StaffPreviewState): boolean {
  return (
    state.active &&
    (state.mode === 'full' || state.mode === 'banner_only') &&
    Boolean(state.bannerKey) &&
    state.usePackBanner
  );
}

export function staffPreviewAffectsBorder(state: StaffPreviewState): boolean {
  return state.active && (state.mode === 'full' || state.mode === 'border_only') && Boolean(state.borderKey);
}
