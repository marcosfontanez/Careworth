import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { ProfileBannerResolution } from '@/lib/customization/profileBanners';
import { getThemePackByBannerKey } from '@/theme/themePacks';
import { Retro80sPremiumBanner } from '@/components/mypage/themePacks/Retro80sPremiumBanner';
import { HealthcareHorrorStoriesPremiumBanner } from '@/components/mypage/themePacks/HealthcareHorrorStoriesPremiumBanner';
import {
  ImageBackground,
  StyleSheet,
  View,
  type ImageStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MY_PULSE_BANNER_HEIGHT } from '@/lib/customization/packAssetCatalog';
import type { AppTheme } from '@/theme/appThemes';
import {
  isHealthcareHorrorStoriesThemeKey,
  isLightAppThemeKey,
  isPremiumPackThemeKey,
  isRetro80sThemeKey,
} from '@/theme/appThemes';
import { colors } from '@/theme';

type Props = {
  resolution: ProfileBannerResolution;
  theme: AppTheme;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  children?: React.ReactNode;
};

const RETRO_SCRIM = ['rgba(9,5,31,0.12)', 'rgba(9,5,31,0.28)', 'rgba(7,3,25,0.55)'] as const;
const HORROR_SCRIM = ['rgba(5,8,20,0.1)', 'rgba(5,8,20,0.32)', 'rgba(2,4,12,0.58)'] as const;
const DEFAULT_SCRIM = ['rgba(6,14,26,0.35)', 'rgba(6,14,26,0.55)', 'rgba(6,14,26,0.82)'] as const;

function CatalogBanner({
  bannerKey,
  scrimColors,
  style,
  children,
}: {
  bannerKey: string;
  scrimColors: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const Banner =
    bannerKey === 'healthcare_horror_stories_banner'
      ? HealthcareHorrorStoriesPremiumBanner
      : Retro80sPremiumBanner;

  return (
    <View style={[styles.cover, styles.coverFill, { minHeight: MY_PULSE_BANNER_HEIGHT }, style]}>
      <Banner fill animate scrimColors={scrimColors} style={StyleSheet.absoluteFillObject} />
      {children}
    </View>
  );
}

export function ProfileBannerRenderer({
  resolution,
  theme,
  style,
  imageStyle,
  children,
}: Props) {
  if (resolution.source === 'upload') {
    return (
      <ImageBackground
        source={{ uri: resolution.url }}
        style={[styles.cover, style]}
        imageStyle={[styles.coverImage, imageStyle]}
      >
        <LinearGradient colors={[...DEFAULT_SCRIM]} pointerEvents="none" style={StyleSheet.absoluteFill} />
        {children}
      </ImageBackground>
    );
  }

  if (resolution.source === 'catalog') {
    const pack = getThemePackByBannerKey(resolution.bannerKey);
    const scrim =
      resolution.bannerKey === 'healthcare_horror_stories_banner' ? HORROR_SCRIM : RETRO_SCRIM;
    return (
      <CatalogBanner bannerKey={resolution.bannerKey} scrimColors={scrim} style={style}>
        {children}
      </CatalogBanner>
    );
  }

  const gradientColors = isPremiumPackThemeKey(theme.key)
    ? ([theme.pageGradient[0], theme.pageGradient[1], `${theme.primary}33`] as const)
    : isLightAppThemeKey(theme.key)
      ? ([theme.pageGradient[0], theme.pageGradient[1], `${theme.primary}22`] as const)
      : ([colors.dark.bg, colors.dark.cardAlt, `${colors.primary.teal}22`] as const);

  const scrim = isHealthcareHorrorStoriesThemeKey(theme.key)
    ? HORROR_SCRIM
    : isRetro80sThemeKey(theme.key)
      ? RETRO_SCRIM
      : DEFAULT_SCRIM;

  return (
    <LinearGradient colors={[...gradientColors]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.cover, style]}>
      <LinearGradient colors={[...scrim]} pointerEvents="none" style={StyleSheet.absoluteFill} />
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', overflow: 'hidden' },
  coverFill: { flex: 1, minHeight: '100%' },
  coverImage: { resizeMode: 'cover' },
});
