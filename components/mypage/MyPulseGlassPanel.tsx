import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { borderRadius as br, shadows, spacing } from '@/theme';
import { isLightAppThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';
import { getSoftCardStyle, usesSemanticThemeRecipes } from '@/theme/appThemeSemantics';
import { CreatorHubGlassBackdrop } from '@/components/pv/CreatorHubGlassBackdrop';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  cornerRadius?: number;
  blurIntensity?: number;
  /** When false, renders frosted gradients only (no native blur). */
  blurEnabled?: boolean;
  /**
   * Use for content that draws outside the card (e.g. Pulse Score tooltip above the row).
   * Glass layers stay inset; children may extend past the rounded rect.
   */
  overflowVisible?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** When true, card rim uses app theme tokens. */
  themed?: boolean;
};

/**
 * Section shell for My Pulse — soft premium card on light themes, frosted glass on Pulse Dark.
 */
export function MyPulseGlassPanel({
  children,
  style,
  padding = spacing.md,
  cornerRadius = br['2xl'],
  blurIntensity = 34,
  blurEnabled = true,
  overflowVisible = false,
  contentStyle,
  themed = false,
}: Props) {
  const theme = useMyPulseSurfaceTheme();
  const recipeThemed = themed && usesSemanticThemeRecipes(theme.key);
  const lightSoft = recipeThemed && isLightAppThemeKey(theme.key);
  const premiumPackSoft = recipeThemed && isPremiumPackThemeKey(theme.key);
  const borderColor = themed ? theme.border : 'rgba(148,163,184,0.22)';
  const r = cornerRadius;

  if (lightSoft || premiumPackSoft) {
    const card = (
      <View
        style={[
          styles.wrap,
          getSoftCardStyle(theme),
          { borderRadius: r },
          overflowVisible ? styles.wrapOverflowVisible : styles.wrapClip,
          !premiumPackSoft ? style : null,
        ]}
      >
        <View style={[styles.foreground, { padding }, contentStyle]}>{children}</View>
      </View>
    );

    if (premiumPackSoft) {
      return (
        <AppThemedCardShell theme={theme} borderRadius={r} style={style}>
          {card}
        </AppThemedCardShell>
      );
    }

    return card;
  }

  return (
    <View
      style={[
        styles.wrap,
        { borderRadius: r, borderColor },
        overflowVisible ? styles.wrapOverflowVisible : styles.wrapClip,
        style,
      ]}
    >
      <CreatorHubGlassBackdrop
        borderRadius={r}
        blurIntensity={blurIntensity}
        blurEnabled={blurEnabled}
        themed={themed}
      />
      <View style={[styles.foreground, { padding }, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.22)',
    ...shadows.subtle,
  },
  wrapClip: {
    overflow: 'hidden',
  },
  wrapOverflowVisible: {
    overflow: 'visible',
  },
  foreground: {
    position: 'relative',
    zIndex: 1,
  },
});
