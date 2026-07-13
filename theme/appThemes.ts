import { colors } from './colors';
import { buildAppThemeSemantics, type AppThemeSemantics } from './appThemeSemantics';

export type AppThemeUnlockType = 'free' | 'iap' | 'subscription' | 'season_pass' | 'earned';

export type AppThemePackStatus = 'available' | 'locked' | 'coming_soon' | 'owned' | 'preview';

export type FreeAppThemeKey = 'pulse_dark' | 'pulse_light' | 'pink_glow' | 'blue_pulse';

export type PremiumAppThemeKey = 'retro_80s' | 'healthcare_horror_stories';

export type AppThemeKey = FreeAppThemeKey | PremiumAppThemeKey;

type AppThemeBase = {
  key: AppThemeKey;
  name: string;
  description: string;
  isFree: boolean;
  isDefault: boolean;
  unlockType: AppThemeUnlockType;
  /** Premium catalog / ownership hint — not a substitute for server entitlements. */
  status?: AppThemePackStatus;
  productId?: string;
  productIdIos?: string;
  productIdAndroid?: string;
  background: string;
  surface: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  secondary: string;
  accent: string;
  accentAlt?: string;
  border: string;
  divider: string;
  success: string;
  warning: string;
  danger: string;
  gradientStart: string;
  gradientEnd: string;
  shadow: string;
  chipBackground: string;
  inputBackground: string;
  tabBackground: string;
  selectedBackground: string;
  pageGradient: readonly [string, string, string];
  textureTop: string;
  textureMid: string;
  textureBottom: string;
};

export type AppTheme = AppThemeBase & {
  semantics: AppThemeSemantics;
};

export const DEFAULT_APP_THEME_KEY: FreeAppThemeKey = 'pulse_dark';

/** Keys allowed in profiles.app_theme_key / profile_theme_key (migrations 314–316). */
export const FREE_APP_THEME_KEYS: readonly FreeAppThemeKey[] = [
  'pulse_dark',
  'pulse_light',
  'pink_glow',
  'blue_pulse',
] as const;

/** @alias FREE_APP_THEME_KEYS — persisted free keys only. */
export const APP_THEME_KEYS = FREE_APP_THEME_KEYS;

export const PREMIUM_APP_THEME_KEYS: readonly PremiumAppThemeKey[] = [
  'retro_80s',
  'healthcare_horror_stories',
] as const;

export const ALL_APP_THEME_KEYS: readonly AppThemeKey[] = [
  ...FREE_APP_THEME_KEYS,
  ...PREMIUM_APP_THEME_KEYS,
] as const;

/**
 * DB check constraints mirror FREE_APP_THEME_KEYS only.
 * Retro 80s is a premium preview theme. Do not persist `retro_80s` to
 * app_theme_key/profile_theme_key until premium entitlement validation and DB
 * constraint updates are implemented.
 */

function finalizeTheme(base: AppThemeBase): AppTheme {
  return { ...base, semantics: buildAppThemeSemantics(base) };
}

const PULSE_DARK: AppTheme = finalizeTheme({
  key: 'pulse_dark',
  name: 'Pulse Dark',
  description: 'The classic PulseVerse dark theme.',
  isFree: true,
  isDefault: true,
  unlockType: 'free',
  background: colors.dark.bg,
  surface: colors.dark.surface,
  card: colors.dark.card,
  cardAlt: colors.dark.cardAlt,
  text: colors.dark.text,
  textMuted: colors.dark.textMuted,
  textInverse: colors.neutral.darkText,
  primary: colors.primary.teal,
  secondary: colors.primary.royal,
  accent: colors.primary.accentCyan,
  border: colors.dark.border,
  divider: colors.dark.borderSubtle,
  success: colors.status.success,
  warning: colors.status.warning,
  danger: colors.status.error,
  gradientStart: '#050A14',
  gradientEnd: colors.dark.bg,
  shadow: 'rgba(0,0,0,0.45)',
  chipBackground: 'rgba(15,28,48,0.92)',
  inputBackground: 'rgba(15,23,42,0.65)',
  tabBackground: 'rgba(15,23,42,0.65)',
  selectedBackground: 'rgba(34,211,238,0.18)',
  pageGradient: ['#050A14', colors.dark.bg, colors.dark.bg],
  textureTop: 'rgba(34,211,238,0.06)',
  textureMid: 'rgba(11,31,58,0.12)',
  textureBottom: 'rgba(0,0,0,0.22)',
});

const PULSE_LIGHT: AppTheme = finalizeTheme({
  key: 'pulse_light',
  name: 'Pulse Light',
  description: 'A clean bright theme for daytime scrolling.',
  isFree: true,
  isDefault: false,
  unlockType: 'free',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  cardAlt: '#EEF2F7',
  text: '#0F172A',
  textMuted: '#475569',
  textInverse: '#FFFFFF',
  primary: '#0D9488',
  secondary: '#2563EB',
  accent: '#0891B2',
  border: '#B8C5D4',
  divider: '#D8E0EA',
  success: '#0D9488',
  warning: '#D97706',
  danger: '#DC2626',
  gradientStart: '#FFFFFF',
  gradientEnd: '#EEF2F7',
  shadow: 'rgba(15,23,42,0.12)',
  chipBackground: '#E8EEF5',
  inputBackground: '#FFFFFF',
  tabBackground: '#EEF2F7',
  selectedBackground: 'rgba(8,145,178,0.20)',
  pageGradient: ['#FFFFFF', '#F4F7FB', '#EEF2F7'],
  textureTop: 'rgba(8,145,178,0.05)',
  textureMid: 'rgba(148,163,184,0.05)',
  textureBottom: 'rgba(15,23,42,0.03)',
});

const PINK_GLOW: AppTheme = finalizeTheme({
  key: 'pink_glow',
  name: 'Pink Glow',
  description: 'Soft blush tones with a warm, polished social feel.',
  isFree: true,
  isDefault: false,
  unlockType: 'free',
  background: '#F3C8D4',
  surface: '#FFFBFC',
  card: '#FFFFFF',
  cardAlt: '#F8E2EA',
  text: '#4A1D34',
  textMuted: '#7A4A66',
  textInverse: '#FFFFFF',
  primary: '#BE185D',
  secondary: '#C084FC',
  accent: '#DB2777',
  border: '#E8A4BC',
  divider: '#F0B8CC',
  success: '#059669',
  warning: '#D97706',
  danger: '#E11D48',
  gradientStart: '#F8E2EA',
  gradientEnd: '#F3C8D4',
  shadow: 'rgba(190,24,93,0.14)',
  chipBackground: '#F5D0DC',
  inputBackground: '#FFFFFF',
  tabBackground: '#F8E2EA',
  selectedBackground: 'rgba(190,24,93,0.22)',
  pageGradient: ['#F8E2EA', '#F3C8D4', '#EFBFD0'],
  textureTop: 'rgba(244,114,182,0.10)',
  textureMid: 'rgba(251,207,232,0.14)',
  textureBottom: 'rgba(190,24,93,0.06)',
});

const BLUE_PULSE: AppTheme = finalizeTheme({
  key: 'blue_pulse',
  name: 'Blue Pulse',
  description: 'Bright sky-blue energy with clean readable cards.',
  isFree: true,
  isDefault: false,
  unlockType: 'free',
  background: '#C5E8F5',
  surface: '#F8FCFF',
  card: '#FFFFFF',
  cardAlt: '#DBF0FE',
  text: '#0F172A',
  textMuted: '#4B6584',
  textInverse: '#FFFFFF',
  primary: '#0369A1',
  secondary: '#38BDF8',
  accent: '#0284C7',
  border: '#7BC8EA',
  divider: '#B8DEF4',
  success: '#0D9488',
  warning: '#D97706',
  danger: '#DC2626',
  gradientStart: '#E8F6FD',
  gradientEnd: '#C5E8F5',
  shadow: 'rgba(2,132,199,0.14)',
  chipBackground: '#D4EEFF',
  inputBackground: '#FFFFFF',
  tabBackground: '#E8F6FD',
  selectedBackground: 'rgba(2,132,199,0.22)',
  pageGradient: ['#E8F6FD', '#C5E8F5', '#B0DFF2'],
  textureTop: 'rgba(14,165,233,0.10)',
  textureMid: 'rgba(56,189,248,0.12)',
  textureBottom: 'rgba(2,132,199,0.06)',
});

/**
 * Retro 80s — premium synthwave pack (preview-only until entitlement + DB constraints ship).
 * Do not persist this key to profiles without server-side unlock validation.
 */
const RETRO_80S: AppTheme = finalizeTheme({
  key: 'retro_80s',
  name: 'Retro 80s',
  description: 'Luxury synthwave — neon glass, sunset grids, chrome trim, and electric profile energy.',
  isFree: false,
  isDefault: false,
  unlockType: 'iap',
  status: 'preview',
  productIdIos: 'com.pulseverse.theme.retro_80s.ios',
  productIdAndroid: 'com.pulseverse.theme.retro_80s.android',
  background: '#050212',
  surface: '#0C0628',
  card: '#140A38',
  cardAlt: '#1E1048',
  text: '#FFF7FF',
  textMuted: '#B8A4FF',
  textInverse: '#09051F',
  primary: '#FF2D9A',
  secondary: '#00E7FF',
  accent: '#8A2BE2',
  accentAlt: '#FF9B2F',
  border: 'rgba(0, 231, 255, 0.48)',
  divider: 'rgba(255, 45, 154, 0.22)',
  success: '#45FFB0',
  warning: '#FFD34D',
  danger: '#FF4F7B',
  gradientStart: '#FF2D9A',
  gradientEnd: '#00E7FF',
  shadow: 'rgba(255, 45, 154, 0.32)',
  chipBackground: 'rgba(255, 45, 154, 0.12)',
  inputBackground: 'rgba(8, 4, 28, 0.92)',
  tabBackground: '#04010E',
  selectedBackground: 'rgba(255, 45, 154, 0.24)',
  pageGradient: ['#12082E', '#09051F', '#050212'],
  textureTop: 'rgba(255, 45, 154, 0.10)',
  textureMid: 'rgba(138, 43, 226, 0.12)',
  textureBottom: 'rgba(0, 231, 255, 0.08)',
});

/** Health Care Horror Stories — premium horror-hospital collectible (preview-only until billing ships). */
const HEALTHCARE_HORROR_STORIES: AppTheme = finalizeTheme({
  key: 'healthcare_horror_stories',
  name: 'Health Care Horror Stories',
  description:
    'Cinematic medical horror — dirty green corridors, monitor glow, emergency crimson accents, and haunted-hospital atmosphere.',
  isFree: false,
  isDefault: false,
  unlockType: 'iap',
  status: 'preview',
  productIdIos: 'com.pulseverse.theme.healthcare_horror_stories.ios',
  productIdAndroid: 'com.pulseverse.theme.healthcare_horror_stories.android',
  background: '#050806',
  surface: '#0A120E',
  card: '#0E1612',
  cardAlt: '#121C16',
  text: '#F5F8FF',
  textMuted: '#8FA896',
  textInverse: '#050806',
  primary: '#42B892',
  secondary: '#2E8F6E',
  accent: '#D81E3A',
  accentAlt: '#1E3A2E',
  border: 'rgba(66, 184, 146, 0.38)',
  divider: 'rgba(216, 30, 58, 0.16)',
  success: '#2E8F6E',
  warning: '#F0526E',
  danger: '#D81E3A',
  gradientStart: '#121A14',
  gradientEnd: '#030504',
  shadow: 'rgba(42, 74, 58, 0.28)',
  chipBackground: 'rgba(66, 184, 146, 0.08)',
  inputBackground: 'rgba(8, 16, 12, 0.94)',
  tabBackground: '#030504',
  selectedBackground: 'rgba(216, 30, 58, 0.14)',
  pageGradient: ['#121A14', '#0A120E', '#030504'],
  textureTop: 'rgba(66, 184, 146, 0.06)',
  textureMid: 'rgba(30, 72, 52, 0.12)',
  textureBottom: 'rgba(216, 30, 58, 0.04)',
});

export const APP_THEMES: Record<FreeAppThemeKey, AppTheme> = {
  pulse_dark: PULSE_DARK,
  pulse_light: PULSE_LIGHT,
  pink_glow: PINK_GLOW,
  blue_pulse: BLUE_PULSE,
};

export const PREMIUM_APP_THEMES: Record<PremiumAppThemeKey, AppTheme> = {
  retro_80s: RETRO_80S,
  healthcare_horror_stories: HEALTHCARE_HORROR_STORIES,
};

export const ALL_APP_THEMES: Record<AppThemeKey, AppTheme> = {
  ...APP_THEMES,
  ...PREMIUM_APP_THEMES,
};

export const APP_THEMES_LIST: AppTheme[] = FREE_APP_THEME_KEYS.map((key) => APP_THEMES[key]);

export const PREMIUM_APP_THEMES_LIST: AppTheme[] = PREMIUM_APP_THEME_KEYS.map(
  (key) => PREMIUM_APP_THEMES[key],
);

export const FREE_APP_THEMES: AppTheme[] = APP_THEMES_LIST;

/** Resolve persisted profile / app theme keys including owned premium packs. */
export function resolvePersistedThemeKey(raw: string | null | undefined): AppThemeKey {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (trimmed === 'retro_80s') return 'retro_80s';
  if (trimmed === 'healthcare_horror_stories') return 'healthcare_horror_stories';
  return resolveAppThemeKey(raw);
}

/** Resolve persisted / free theme keys only — invalid → pulse_dark. */
export function resolveAppThemeKey(raw: string | null | undefined): FreeAppThemeKey {
  if (raw && FREE_APP_THEME_KEYS.includes(raw as FreeAppThemeKey)) {
    return raw as FreeAppThemeKey;
  }
  return DEFAULT_APP_THEME_KEY;
}

/** Free themes for active app shell — invalid → pulse_dark. */
export function getAppTheme(key: string | null | undefined): AppTheme {
  return APP_THEMES[resolveAppThemeKey(key)];
}

/** Full registry lookup including premium preview themes. */
export function getAppThemeByKey(key: AppThemeKey): AppTheme {
  return ALL_APP_THEMES[key];
}

export function isPremiumThemeKey(key: AppThemeKey): key is PremiumAppThemeKey {
  return PREMIUM_APP_THEME_KEYS.includes(key as PremiumAppThemeKey);
}

/** Light free themes — segment tabs, blur tint, contrast helpers. Premium dark themes return false. */
export function isLightAppThemeKey(key: AppThemeKey): boolean {
  return key === 'pulse_light' || key === 'pink_glow' || key === 'blue_pulse';
}

export function isRetro80sThemeKey(key: AppThemeKey): boolean {
  return key === 'retro_80s';
}

export function isHealthcareHorrorStoriesThemeKey(key: AppThemeKey): boolean {
  return key === 'healthcare_horror_stories';
}

export function isPremiumPackThemeKey(key: AppThemeKey): key is PremiumAppThemeKey {
  return isPremiumThemeKey(key);
}
