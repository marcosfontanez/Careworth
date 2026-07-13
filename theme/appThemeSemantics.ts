import type { TextStyle, ViewStyle } from 'react-native';
import type { AppThemeKey } from './appThemes';
import { isHealthcareHorrorStoriesThemeKey, isPremiumPackThemeKey, isRetro80sThemeKey } from './appThemes';

/** Semantic UI recipes derived from base theme tokens — use these instead of guessing colors. */
export type AppThemeSemantics = {
  screenBackground: string;
  safeAreaBackground: string;
  statusBarStyle: 'light' | 'dark';
  headerBackground: string;
  navBackground: string;
  tabBarBackground: string;
  cardBackground: string;
  cardElevatedBackground: string;
  cardMutedBackground: string;
  cardBorder: string;
  sectionTitle: string;
  sectionSubtitle: string;
  sectionKicker: string;
  sectionMeta: string;
  softCardBackground: string;
  softCardBorder: string;
  softCardTitle: string;
  softCardText: string;
  softCardMutedText: string;
  softCardShadow: string;
  softCardGradientStart: string;
  softCardGradientEnd: string;
  elevatedCardBackground: string;
  elevatedCardBorder: string;
  elevatedCardTitle: string;
  elevatedCardText: string;
  elevatedCardMutedText: string;
  mediaCardBackground: string;
  mediaCardBorder: string;
  mediaCardTitle: string;
  mediaCardText: string;
  mediaCardMutedText: string;
  mediaCardOverlayText: string;
  pillBackground: string;
  pillBorder: string;
  pillText: string;
  selectedPillBackground: string;
  selectedPillBorder: string;
  selectedPillText: string;
  disabledPillBackground: string;
  disabledPillText: string;
  primaryButtonBackground: string;
  primaryButtonText: string;
  secondaryButtonBackground: string;
  secondaryButtonText: string;
  ghostButtonBackground: string;
  ghostButtonText: string;
  iconChipBackground: string;
  iconChipBorder: string;
  iconChipColor: string;
  inputBackground: string;
  inputText: string;
  inputPlaceholder: string;
  modalBackground: string;
  sheetBackground: string;
  overlayBackground: string;
  onPrimary: string;
  onAccent: string;
  shadowColor: string;
  outlineStrong: string;
  outlineSoft: string;
  buttonOutline: string;
  cardOutline: string;
  sectionDivider: string;
};

export type ThemedCardVariant = 'default' | 'elevated' | 'muted' | 'soft' | 'media';

export type ThemeColorInput = {
  key: AppThemeKey;
  background: string;
  surface: string;
  card: string;
  cardAlt: string;
  gradientStart: string;
  text: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  accent: string;
  secondary: string;
  border: string;
  divider: string;
  shadow: string;
  chipBackground: string;
  inputBackground: string;
  tabBackground: string;
  selectedBackground: string;
};

export type PillState = 'default' | 'selected' | 'disabled';

export function getThemeStatusBarStyle(theme: ThemeColorInput): 'light' | 'dark' {
  if (isPremiumPackThemeKey(theme.key)) return 'light';
  return isLightThemeKey(theme.key) ? 'dark' : 'light';
}

function isLightThemeKey(key: AppThemeKey): boolean {
  return key === 'pulse_light' || key === 'pink_glow' || key === 'blue_pulse';
}

function buildRetro80sSemantics(theme: ThemeColorInput): AppThemeSemantics {
  return {
    screenBackground: theme.background,
    safeAreaBackground: theme.background,
    statusBarStyle: 'light',
    headerBackground: 'rgba(12, 6, 40, 0.94)',
    navBackground: 'rgba(10, 5, 34, 0.96)',
    tabBarBackground: theme.tabBackground,
    cardBackground: 'rgba(20, 10, 56, 0.88)',
    cardElevatedBackground: 'rgba(30, 16, 72, 0.92)',
    cardMutedBackground: 'rgba(14, 8, 42, 0.82)',
    cardBorder: 'rgba(0, 231, 255, 0.38)',
    sectionTitle: theme.text,
    sectionSubtitle: theme.textMuted,
    sectionKicker: theme.secondary,
    sectionMeta: theme.textMuted,
    softCardBackground: 'rgba(16, 8, 46, 0.86)',
    softCardBorder: 'rgba(255, 45, 154, 0.52)',
    softCardTitle: theme.text,
    softCardText: theme.text,
    softCardMutedText: theme.textMuted,
    softCardShadow: 'rgba(0, 231, 255, 0.35)',
    softCardGradientStart: 'rgba(255, 45, 154, 0.22)',
    softCardGradientEnd: 'rgba(0, 231, 255, 0.14)',
    elevatedCardBackground: 'rgba(24, 12, 58, 0.94)',
    elevatedCardBorder: 'rgba(255, 155, 47, 0.42)',
    elevatedCardTitle: theme.text,
    elevatedCardText: theme.text,
    elevatedCardMutedText: theme.textMuted,
    mediaCardBackground: 'rgba(8, 4, 26, 0.96)',
    mediaCardBorder: 'rgba(0, 231, 255, 0.45)',
    mediaCardTitle: theme.text,
    mediaCardText: theme.text,
    mediaCardMutedText: theme.textMuted,
    mediaCardOverlayText: '#FFFFFF',
    pillBackground: 'rgba(8, 4, 28, 0.82)',
    pillBorder: 'rgba(0, 231, 255, 0.48)',
    pillText: theme.text,
    selectedPillBackground: 'rgba(255, 45, 154, 0.28)',
    selectedPillBorder: '#00E7FF',
    selectedPillText: theme.text,
    disabledPillBackground: 'rgba(6, 3, 20, 0.92)',
    disabledPillText: theme.textMuted,
    primaryButtonBackground: theme.primary,
    primaryButtonText: '#FFF7FF',
    secondaryButtonBackground: 'rgba(12, 6, 38, 0.92)',
    secondaryButtonText: theme.secondary,
    ghostButtonBackground: 'transparent',
    ghostButtonText: theme.secondary,
    iconChipBackground: 'rgba(10, 5, 32, 0.92)',
    iconChipBorder: 'rgba(255, 45, 154, 0.55)',
    iconChipColor: theme.secondary,
    inputBackground: theme.inputBackground,
    inputText: theme.text,
    inputPlaceholder: theme.textMuted,
    modalBackground: 'rgba(18, 10, 48, 0.98)',
    sheetBackground: theme.surface,
    overlayBackground: 'rgba(5, 2, 18, 0.88)',
    onPrimary: '#FFF7FF',
    onAccent: theme.text,
    shadowColor: 'rgba(255, 45, 154, 0.38)',
    outlineStrong: 'rgba(0, 231, 255, 0.72)',
    outlineSoft: 'rgba(255, 45, 154, 0.32)',
    buttonOutline: 'rgba(0, 231, 255, 0.62)',
    cardOutline: 'rgba(255, 45, 154, 0.48)',
    sectionDivider: 'rgba(138, 43, 226, 0.28)',
  };
}

function buildHealthcareHorrorStoriesSemantics(theme: ThemeColorInput): AppThemeSemantics {
  return {
    screenBackground: theme.background,
    safeAreaBackground: theme.background,
    statusBarStyle: 'light',
    headerBackground: 'rgba(8, 16, 12, 0.96)',
    navBackground: 'rgba(4, 8, 6, 0.98)',
    tabBarBackground: theme.tabBackground,
    cardBackground: 'rgba(12, 20, 16, 0.9)',
    cardElevatedBackground: 'rgba(16, 26, 20, 0.94)',
    cardMutedBackground: 'rgba(10, 16, 12, 0.86)',
    cardBorder: 'rgba(66, 184, 146, 0.32)',
    sectionTitle: theme.text,
    sectionSubtitle: theme.textMuted,
    sectionKicker: theme.primary,
    sectionMeta: theme.textMuted,
    softCardBackground: 'rgba(10, 18, 14, 0.88)',
    softCardBorder: 'rgba(66, 184, 146, 0.42)',
    softCardTitle: theme.text,
    softCardText: theme.text,
    softCardMutedText: theme.textMuted,
    softCardShadow: 'rgba(42, 74, 58, 0.28)',
    softCardGradientStart: 'rgba(66, 184, 146, 0.10)',
    softCardGradientEnd: 'rgba(8, 18, 12, 0.14)',
    elevatedCardBackground: 'rgba(14, 22, 18, 0.95)',
    elevatedCardBorder: 'rgba(46, 143, 110, 0.36)',
    elevatedCardTitle: theme.text,
    elevatedCardText: theme.text,
    elevatedCardMutedText: theme.textMuted,
    mediaCardBackground: 'rgba(4, 8, 6, 0.97)',
    mediaCardBorder: 'rgba(66, 184, 146, 0.36)',
    mediaCardTitle: theme.text,
    mediaCardText: theme.text,
    mediaCardMutedText: theme.textMuted,
    mediaCardOverlayText: '#F5F8FF',
    pillBackground: 'rgba(8, 14, 10, 0.88)',
    pillBorder: 'rgba(66, 184, 146, 0.38)',
    pillText: theme.text,
    selectedPillBackground: 'rgba(216, 30, 58, 0.16)',
    selectedPillBorder: '#D81E3A',
    selectedPillText: theme.text,
    disabledPillBackground: 'rgba(4, 8, 6, 0.94)',
    disabledPillText: theme.textMuted,
    primaryButtonBackground: theme.accent,
    primaryButtonText: '#F5F8FF',
    secondaryButtonBackground: 'rgba(8, 16, 12, 0.94)',
    secondaryButtonText: theme.primary,
    ghostButtonBackground: 'transparent',
    ghostButtonText: theme.primary,
    iconChipBackground: 'rgba(8, 14, 10, 0.94)',
    iconChipBorder: 'rgba(216, 30, 58, 0.45)',
    iconChipColor: theme.primary,
    inputBackground: theme.inputBackground,
    inputText: theme.text,
    inputPlaceholder: theme.textMuted,
    modalBackground: 'rgba(6, 12, 10, 0.98)',
    sheetBackground: theme.surface,
    overlayBackground: 'rgba(2, 4, 3, 0.9)',
    onPrimary: '#F5F8FF',
    onAccent: theme.text,
    shadowColor: 'rgba(42, 74, 58, 0.28)',
    outlineStrong: 'rgba(66, 184, 146, 0.62)',
    outlineSoft: 'rgba(216, 30, 58, 0.28)',
    buttonOutline: 'rgba(66, 184, 146, 0.50)',
    cardOutline: 'rgba(46, 143, 110, 0.38)',
    sectionDivider: 'rgba(30, 72, 52, 0.22)',
  };
}

/** Light free themes + premium packs use semantic recipe helpers in shared UI. */
export function usesSemanticThemeRecipes(key: AppThemeKey): boolean {
  return isLightThemeKey(key) || isPremiumPackThemeKey(key);
}

export function buildAppThemeSemantics(theme: ThemeColorInput): AppThemeSemantics {
  if (isRetro80sThemeKey(theme.key)) {
    return buildRetro80sSemantics(theme);
  }
  if (isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return buildHealthcareHorrorStoriesSemantics(theme);
  }

  const light = isLightThemeKey(theme.key);

  const sectionTitle = light ? theme.text : theme.text;
  const sectionSubtitle = light ? theme.textMuted : theme.textMuted;
  const sectionKicker = light ? theme.accent : theme.accent;
  const sectionMeta = light ? theme.textMuted : theme.textMuted;

  const softCardBackground = light ? theme.card : theme.card;
  const softCardBorder = light ? theme.border : theme.border;
  const elevatedCardBorder = light ? theme.border : theme.border;
  const pillBorder = light ? theme.border : theme.border;
  const selectedPillBorder = light ? theme.primary : `${theme.primary}88`;
  const buttonOutline = light ? theme.border : theme.border;
  const cardOutline = light ? theme.border : theme.border;
  const outlineStrong = light ? theme.border : theme.border;
  const outlineSoft = light ? theme.divider : theme.divider;
  const sectionDivider = light ? theme.divider : theme.divider;
  const softCardTitle = light ? theme.text : theme.text;
  const softCardText = light ? theme.text : theme.text;
  const softCardMutedText = light ? theme.textMuted : theme.textMuted;

  const mediaCardBackground = light ? '#0B1220' : theme.card;
  const mediaCardBorder = light ? 'rgba(34,211,238,0.22)' : theme.border;
  const mediaCardTitle = '#FFFFFF';
  const mediaCardText = '#F8FAFC';
  const mediaCardMutedText = light ? 'rgba(226,232,240,0.72)' : theme.textMuted;

  const pillBackground = light ? theme.chipBackground : theme.chipBackground;
  const pillText = light ? theme.text : theme.textMuted;
  const selectedPillBackground = light ? theme.selectedBackground : theme.selectedBackground;
  const selectedPillText = light ? theme.text : theme.text;
  const disabledPillBackground = light ? theme.divider : 'rgba(15,23,42,0.45)';
  const disabledPillText = light ? theme.textMuted : theme.textMuted;

  return {
    screenBackground: theme.background,
    safeAreaBackground: theme.background,
    statusBarStyle: getThemeStatusBarStyle(theme),
    headerBackground: theme.surface,
    navBackground: theme.surface,
    tabBarBackground: theme.tabBackground,
    cardBackground: theme.card,
    cardElevatedBackground: theme.surface,
    cardMutedBackground: theme.cardAlt,
    cardBorder: theme.border,
    sectionTitle,
    sectionSubtitle,
    sectionKicker,
    sectionMeta,
    softCardBackground,
    softCardBorder,
    softCardTitle,
    softCardText,
    softCardMutedText,
    softCardShadow: theme.shadow,
    softCardGradientStart: light ? theme.card : theme.card,
    softCardGradientEnd: light ? theme.cardAlt : theme.cardAlt,
    elevatedCardBackground: light ? theme.surface : theme.surface,
    elevatedCardBorder,
    elevatedCardTitle: softCardTitle,
    elevatedCardText: softCardText,
    elevatedCardMutedText: softCardMutedText,
    mediaCardBackground,
    mediaCardBorder,
    mediaCardTitle,
    mediaCardText,
    mediaCardMutedText,
    mediaCardOverlayText: '#FFFFFF',
    pillBackground,
    pillBorder,
    pillText,
    selectedPillBackground,
    selectedPillBorder,
    selectedPillText,
    disabledPillBackground,
    disabledPillText,
    primaryButtonBackground: theme.primary,
    primaryButtonText: theme.textInverse,
    secondaryButtonBackground: theme.chipBackground,
    secondaryButtonText: theme.text,
    ghostButtonBackground: 'transparent',
    ghostButtonText: theme.textMuted,
    iconChipBackground: light ? theme.card : theme.chipBackground,
    iconChipBorder: theme.border,
    iconChipColor: theme.primary,
    inputBackground: theme.inputBackground,
    inputText: theme.text,
    inputPlaceholder: theme.textMuted,
    modalBackground: theme.card,
    sheetBackground: theme.surface,
    overlayBackground: theme.shadow,
    onPrimary: theme.textInverse,
    onAccent: theme.textInverse,
    shadowColor: theme.shadow,
    outlineStrong,
    outlineSoft,
    buttonOutline,
    cardOutline,
    sectionDivider,
  };
}

export function getSectionTextStyles(theme: ThemeColorInput & { semantics: AppThemeSemantics }) {
  const s = theme.semantics;
  return {
    title: { color: s.sectionTitle } satisfies TextStyle,
    subtitle: { color: s.sectionSubtitle } satisfies TextStyle,
    kicker: { color: s.sectionKicker } satisfies TextStyle,
    meta: { color: s.sectionMeta } satisfies TextStyle,
  } as const;
}

export function getHealthcareHorrorCardGradientColors(
  theme: ThemeColorInput,
): [string, string, string] {
  return [theme.gradientStart, theme.card, `${theme.accent}38`];
}

export function getSoftCardStyle(theme: ThemeColorInput & { semantics: AppThemeSemantics }): ViewStyle {
  const s = theme.semantics;
  if (isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return {
      backgroundColor: 'transparent',
      borderColor: s.softCardBorder,
      borderWidth: 1.5,
      shadowColor: s.softCardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.42,
      shadowRadius: 18,
      elevation: 8,
    };
  }
  if (isPremiumPackThemeKey(theme.key)) {
    return {
      backgroundColor: s.softCardBackground,
      borderColor: s.softCardBorder,
      borderWidth: 1.5,
      shadowColor: s.softCardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.42,
      shadowRadius: 18,
      elevation: 8,
    };
  }
  return {
    backgroundColor: s.softCardBackground,
    borderColor: s.softCardBorder,
    borderWidth: 1,
    shadowColor: s.softCardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isLightThemeKey(theme.key) ? 0.12 : 0.22,
    shadowRadius: isLightThemeKey(theme.key) ? 14 : 12,
    elevation: isLightThemeKey(theme.key) ? 2 : 4,
  };
}

export function getSoftCardTextStyles(theme: ThemeColorInput & { semantics: AppThemeSemantics }) {
  const s = theme.semantics;
  return {
    title: { color: s.softCardTitle } satisfies TextStyle,
    body: { color: s.softCardText } satisfies TextStyle,
    muted: { color: s.softCardMutedText } satisfies TextStyle,
  } as const;
}

export function getMediaCardStyle(theme: ThemeColorInput & { semantics: AppThemeSemantics }): ViewStyle {
  const s = theme.semantics;
  return {
    backgroundColor: s.mediaCardBackground,
    borderColor: s.mediaCardBorder,
    borderWidth: 1,
  };
}

export function getMediaCardTextStyles(theme: ThemeColorInput & { semantics: AppThemeSemantics }) {
  const s = theme.semantics;
  return {
    title: { color: s.mediaCardTitle } satisfies TextStyle,
    body: { color: s.mediaCardText } satisfies TextStyle,
    muted: { color: s.mediaCardMutedText } satisfies TextStyle,
    overlay: { color: s.mediaCardOverlayText } satisfies TextStyle,
  } as const;
}

export function getPillStyle(
  theme: ThemeColorInput & { semantics: AppThemeSemantics },
  state: PillState = 'default',
): ViewStyle {
  const s = theme.semantics;
  if (state === 'selected') {
    if (isPremiumPackThemeKey(theme.key)) {
      return {
        backgroundColor: s.selectedPillBackground,
        borderColor: s.selectedPillBorder,
        borderWidth: 1.5,
        shadowColor: '#00E7FF',
        shadowOpacity: 0.45,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 0 },
        elevation: 6,
      };
    }
    return {
      backgroundColor: s.selectedPillBackground,
      borderColor: s.selectedPillBorder,
      borderWidth: 1,
    };
  }
  if (state === 'disabled') {
    return {
      backgroundColor: s.disabledPillBackground,
      borderColor: s.pillBorder,
      borderWidth: 1,
    };
  }
  return {
    backgroundColor: s.pillBackground,
    borderColor: s.pillBorder,
    borderWidth: 1,
  };
}

export function getPillTextStyle(
  theme: ThemeColorInput & { semantics: AppThemeSemantics },
  state: PillState = 'default',
): TextStyle {
  const s = theme.semantics;
  if (state === 'selected') return { color: s.selectedPillText };
  if (state === 'disabled') return { color: s.disabledPillText };
  return { color: s.pillText };
}

export function getThemedCardStyle(
  theme: ThemeColorInput & { semantics: AppThemeSemantics },
  variant: ThemedCardVariant = 'default',
) {
  if (variant === 'soft') return getSoftCardStyle(theme);
  if (variant === 'media') return getMediaCardStyle(theme);
  const s = theme.semantics;
  const bg =
    variant === 'elevated'
      ? s.cardElevatedBackground
      : variant === 'muted'
        ? s.cardMutedBackground
        : s.cardBackground;
  return {
    backgroundColor: bg,
    borderColor: s.cardBorder,
    borderWidth: 1,
  } as const;
}

export function getThemedButtonStyle(
  theme: ThemeColorInput & { semantics: AppThemeSemantics },
  variant: 'primary' | 'secondary' | 'ghost' = 'primary',
) {
  const s = theme.semantics;
  if (variant === 'ghost') {
    return {
      backgroundColor: s.ghostButtonBackground,
      borderColor: 'transparent',
      borderWidth: 0,
    } as const;
  }
  if (variant === 'secondary') {
    if (isPremiumPackThemeKey(theme.key)) {
      return {
        backgroundColor: s.secondaryButtonBackground,
        borderColor: s.buttonOutline,
        borderWidth: 1.5,
      } as const;
    }
    return {
      backgroundColor: s.secondaryButtonBackground,
      borderColor: s.cardBorder,
      borderWidth: 1,
    } as const;
  }
  if (isPremiumPackThemeKey(theme.key)) {
    return {
      backgroundColor: s.primaryButtonBackground,
      borderColor: 'rgba(255,255,255,0.22)',
      borderWidth: 1,
      shadowColor: s.shadowColor,
      shadowOpacity: 0.55,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 4 },
      elevation: 8,
    } as const;
  }
  return {
    backgroundColor: s.primaryButtonBackground,
    borderColor: 'transparent',
    borderWidth: 0,
  } as const;
}

export function getThemedButtonTextColor(
  theme: ThemeColorInput & { semantics: AppThemeSemantics },
  variant: 'primary' | 'secondary' | 'ghost' = 'primary',
) {
  const s = theme.semantics;
  if (variant === 'primary') return s.primaryButtonText;
  if (variant === 'ghost') return s.ghostButtonText;
  return s.secondaryButtonText;
}

export function createThemeTextStyles(theme: ThemeColorInput) {
  return {
    title: { color: theme.text },
    body: { color: theme.text },
    muted: { color: theme.textMuted },
    accent: { color: theme.accent },
  } as const;
}

/** Border Vault (/my-borders) — chips, hero, sheets, empty states. */
export function createBorderVaultThemeStyles(theme: ThemeColorInput & { semantics: AppThemeSemantics }) {
  const s = theme.semantics;
  const card = getThemedCardStyle(theme);
  const cardMuted = getThemedCardStyle(theme, 'muted');
  const primaryBtn = getThemedButtonStyle(theme, 'primary');
  return {
    root: { backgroundColor: theme.background },
    text: { color: theme.text },
    textMuted: { color: theme.textMuted },
    card,
    cardMuted,
    chip: {
      borderColor: s.cardBorder,
      backgroundColor: s.pillBackground,
    },
    chipOn: {
      borderColor: s.selectedPillBorder,
      backgroundColor: s.selectedPillBackground,
    },
    chipText: { color: s.pillText },
    chipTextOn: { color: s.selectedPillText },
    heroShell: { borderColor: s.cardBorder },
    heroGradient: [`${theme.primary}59`, theme.card, theme.cardAlt] as const,
    statsGradient: [theme.cardAlt, theme.card] as const,
    statsRow: {
      borderColor: s.cardBorder,
      backgroundColor: s.cardMutedBackground,
    },
    statDivider: { backgroundColor: theme.divider },
    sectionKicker: { color: s.sectionKicker },
    sectionTitle: { color: s.sectionTitle },
    gridHeading: { color: theme.text },
    heroEyebrow: { color: theme.accent },
    heroName: { color: theme.text },
    heroCollection: { color: theme.textMuted },
    heroCollectionLabel: { color: `${theme.accent}E0` },
    heroCta: {
      borderColor: `${theme.primary}66`,
      backgroundColor: theme.selectedBackground,
    },
    heroCtaText: { color: theme.primary },
    heroSrcPill: {
      borderColor: s.cardBorder,
      backgroundColor: s.pillBackground,
    },
    heroSrcPillText: { color: theme.text },
    heroGlow: { backgroundColor: `${theme.primary}1F` },
    primaryBtn,
    primaryBtnText: { color: getThemedButtonTextColor(theme, 'primary') },
    emptyCard: cardMuted,
    emptyOrb: {
      borderColor: `${theme.primary}47`,
      backgroundColor: theme.selectedBackground,
    },
    vaultRule: { backgroundColor: `${theme.primary}33` },
    filterFab: { borderColor: `${theme.primary}66` },
    filterFabGradient: [`${theme.primary}59`, `${theme.secondary}40`] as const,
    filterBadge: { backgroundColor: theme.primary },
    filterBadgeText: { color: theme.textInverse },
    textLink: { color: theme.primary },
    sheetBackdrop: { backgroundColor: s.overlayBackground },
    sheet: {
      backgroundColor: s.sheetBackground,
      borderColor: s.cardBorder,
    },
    sheetTitle: { color: theme.text },
    sheetSubtitle: { color: theme.textMuted },
    pickerSection: { color: theme.textMuted },
    pill: getPillStyle(theme),
    pillOn: getPillStyle(theme, 'selected'),
    pillText: getPillTextStyle(theme),
    optionRow: { borderColor: s.cardBorder },
    optionRowOn: { backgroundColor: s.selectedPillBackground },
    optionText: { color: theme.text },
    resetBtn: {
      borderColor: s.cardBorder,
      backgroundColor: s.pillBackground,
    },
    resetBtnText: { color: theme.textMuted },
    pulseModalBackdrop: { backgroundColor: s.overlayBackground },
    pulseDetailSheet: card,
    pulseDetailTitle: { color: theme.text },
    pulseDetailName: { color: theme.text },
    pulseDetailSub: { color: theme.textMuted },
    pulseDetailTag: { color: theme.textMuted },
    pulseDetailPrimary: primaryBtn,
    pulseDetailPrimaryText: { color: getThemedButtonTextColor(theme, 'primary') },
    pulseDetailGhost: {
      borderColor: s.cardBorder,
      backgroundColor: s.pillBackground,
    },
    pulseDetailGhostText: { color: theme.textMuted },
    embeddedGateText: { color: theme.textMuted },
    loadingHint: { color: theme.textMuted },
  } as const;
}
