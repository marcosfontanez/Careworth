import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';
import { isLightAppThemeKey } from '@/theme/appThemes';

type Props = {
  /** Parent must use `overflow: 'hidden'` and the same radius. */
  borderRadius: number;
  /** Native blur; web uses a frosted veil instead. */
  blurIntensity?: number;
  /**
   * When false, skip {@link BlurView} and use the frosted gradient veil only.
   * Saves GPU during scroll and on Android where blur is especially costly.
   */
  blurEnabled?: boolean;
  /** When true, glass tints follow the selected app theme. */
  themed?: boolean;
};

/**
 * Frosted glass stack used on Creator Hub rows/panels — aligned with ShopEntryCard /
 * FeaturedShopHero (blur + depth tint + accent wash + top specular).
 */
export function CreatorHubGlassBackdrop({
  borderRadius: r,
  blurIntensity = 42,
  blurEnabled = true,
  themed = false,
}: Props) {
  const theme = useMyPulseSurfaceTheme();
  const light = themed && isLightAppThemeKey(theme.key);
  const corner = { borderRadius: r };
  const useNativeBlur = blurEnabled && Platform.OS !== 'web';
  const blurTint = light ? 'light' : 'dark';

  const depthColors = light
    ? ([
        `${theme.card}CC`,
        `${theme.cardAlt}F0`,
        `${theme.surface}E8`,
      ] as const)
    : ([
        'rgba(6,14,26,0.40)',
        'rgba(3,7,18,0.74)',
        'rgba(8,15,35,0.60)',
      ] as const);

  const accentWash = light
    ? ([`${theme.accent}12`, 'rgba(0,0,0,0)', `${theme.secondary}10`] as const)
    : (['rgba(56,189,248,0.09)', 'rgba(0,0,0,0)', 'rgba(99,102,241,0.08)'] as const);

  const shimmerColors = light
    ? (['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.35)', 'transparent'] as const)
    : (['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.07)', 'transparent'] as const);

  return (
    <>
      {useNativeBlur ? (
        <BlurView
          intensity={blurIntensity}
          tint={blurTint}
          style={[StyleSheet.absoluteFill, corner]}
          pointerEvents="none"
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            light ? styles.webVeilLight : styles.webVeil,
            corner,
            light ? { backgroundColor: `${theme.card}D9` } : undefined,
          ]}
          pointerEvents="none"
        />
      )}
      <LinearGradient
        colors={[...depthColors]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, corner]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[...accentWash]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, corner]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[...shimmerColors]}
        locations={[0, 0.17, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.topShimmer, { borderTopLeftRadius: r, borderTopRightRadius: r }]}
        pointerEvents="none"
      />
    </>
  );
}

const styles = StyleSheet.create({
  webVeil: {
    backgroundColor: 'rgba(15,23,42,0.56)',
  },
  webVeilLight: {
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  topShimmer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '38%',
  },
});
