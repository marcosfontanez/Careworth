import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  type ColorValue,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { RETRO_80S_BANNER_ASSET } from '@/lib/customization/packAssetCatalog';
import { Retro80sBannerGridGlow } from './Retro80sBannerGridGlow';

type Props = {
  height?: number;
  fill?: boolean;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  /** Street-neon perspective pulses + horizon/sun glow (respects reduce motion). */
  animate?: boolean;
  /** Optional identity scrim — rendered **above** raster, **below** neon overlay. */
  scrimColors?: readonly [ColorValue, ColorValue, ...ColorValue[]];
};

/**
 * Retro 80s premium My Pulse banner — raster → optional scrim → synthwave neon overlay (top).
 */
export function Retro80sPremiumBanner({
  height = 120,
  fill = false,
  borderRadius = 0,
  style,
  animate = true,
  scrimColors,
}: Props) {
  const [layoutWidth, setLayoutWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const next = Math.round(e.nativeEvent.layout.width);
    if (next > 0 && next !== layoutWidth) setLayoutWidth(next);
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        fill ? styles.fill : { height },
        { borderRadius, overflow: 'hidden' },
        style,
      ]}
    >
      <Image
        source={RETRO_80S_BANNER_ASSET}
        style={styles.layer}
        contentFit="cover"
        transition={120}
        accessibilityIgnoresInvertColors
      />
      {scrimColors ? (
        <LinearGradient colors={scrimColors} pointerEvents="none" style={styles.layer} />
      ) : null}
      {animate && layoutWidth > 0 ? (
        <Retro80sBannerGridGlow containerWidth={layoutWidth} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  layer: { ...StyleSheet.absoluteFillObject },
});
