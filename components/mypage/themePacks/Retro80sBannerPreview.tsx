import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Retro80sPremiumBanner } from './Retro80sPremiumBanner';
import { borderRadius } from '@/theme';

type Props = {
  height?: number;
  fill?: boolean;
  borderRadius?: number;
  variant?: 'hero' | 'compact' | 'default';
  style?: StyleProp<ViewStyle>;
  animate?: boolean;
};

/**
 * Retro 80s pack banner preview — bundled raster + synthwave street neon overlay.
 */
export function Retro80sBannerPreview({
  height = 120,
  fill = false,
  borderRadius: radius = borderRadius.lg,
  variant = 'default',
  style,
  animate = true,
}: Props) {
  const isHero = variant === 'hero';
  const shellRadius = isHero ? 0 : radius;

  return (
    <Retro80sPremiumBanner
      height={height}
      fill={fill}
      borderRadius={shellRadius}
      animate={animate}
      style={[isHero ? null : styles.bordered, style]}
    />
  );
}

const styles = StyleSheet.create({
  bordered: {
    borderWidth: 1,
    borderColor: 'rgba(255, 45, 154, 0.42)',
  },
});
