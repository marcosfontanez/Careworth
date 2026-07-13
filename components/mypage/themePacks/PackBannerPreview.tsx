import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { ThemePackBannerKey } from '@/theme/themePacks';
import { Retro80sBannerPreview } from './Retro80sBannerPreview';
import { HealthcareHorrorStoriesPremiumBanner } from './HealthcareHorrorStoriesPremiumBanner';
import { borderRadius as defaultRadius } from '@/theme';

type Props = {
  bannerKey: ThemePackBannerKey;
  height?: number;
  fill?: boolean;
  borderRadius?: number;
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PackBannerPreview({
  bannerKey,
  height = 120,
  fill = false,
  borderRadius = defaultRadius.lg,
  animate = true,
  style,
}: Props) {
  if (bannerKey === 'healthcare_horror_stories_banner') {
    return (
      <HealthcareHorrorStoriesPremiumBanner
        height={height}
        fill={fill}
        borderRadius={borderRadius}
        animate={animate}
        style={style}
      />
    );
  }
  return (
    <Retro80sBannerPreview
      height={height}
      fill={fill}
      borderRadius={borderRadius}
      variant="default"
      animate={animate}
      style={style}
    />
  );
}
