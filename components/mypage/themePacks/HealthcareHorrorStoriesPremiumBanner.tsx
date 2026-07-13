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
import { HEALTHCARE_HORROR_STORIES_BANNER_ASSET } from '@/lib/customization/packAssetCatalog';
import { HealthcareHorrorStoriesBannerEcgGlow } from './HealthcareHorrorStoriesBannerEcgGlow';

type Props = {
  height?: number;
  fill?: boolean;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  animate?: boolean;
  scrimColors?: readonly [ColorValue, ColorValue, ...ColorValue[]];
};

/** Health Care Horror Stories premium My Pulse banner — corridor raster + ECG overlay. */
export function HealthcareHorrorStoriesPremiumBanner({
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
      style={[fill ? styles.fill : { height }, { borderRadius, overflow: 'hidden' }, style]}
    >
      <Image
        source={HEALTHCARE_HORROR_STORIES_BANNER_ASSET}
        style={styles.layer}
        contentFit="cover"
        contentPosition={{ top: '28%' }}
        transition={120}
        accessibilityIgnoresInvertColors
      />
      {scrimColors ? (
        <LinearGradient colors={scrimColors} pointerEvents="none" style={styles.layer} />
      ) : null}
      {animate && layoutWidth > 0 ? (
        <HealthcareHorrorStoriesBannerEcgGlow containerWidth={layoutWidth} containerHeight={height} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  layer: { ...StyleSheet.absoluteFillObject },
});
