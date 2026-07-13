import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
  RETRO_80S_BORDER_ASSET,
} from '@/lib/customization/packAssetCatalog';
import { rasterRingOuterBoxSide } from '@/lib/pulseRingRasterAssets';
import { Retro80sBorderFx } from '@/components/theme/retro80s/Retro80sBorderFx';
import { avatarThumb } from '@/lib/storage';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { colors } from '@/theme';

type Props = {
  photoDiameter: number;
  avatarUrl?: string | null;
  showPlaceholder?: boolean;
  animate?: boolean;
};

/**
 * Retro 80s raster ring — transparent PNG over circular photo (PodiumRasterRingStack layout).
 */
export const Retro80sRasterBorderRing = memo(function Retro80sRasterBorderRing({
  photoDiameter,
  avatarUrl,
  showPlaceholder = true,
  animate = true,
}: Props) {
  const innerFrac = RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC;
  const outerBox = rasterRingOuterBoxSide(photoDiameter, innerFrac);
  const uri = avatarUrl?.trim() ? avatarThumb(avatarUrl.trim(), Math.round(photoDiameter * 1.5)) : null;

  const photoStyle = {
    width: photoDiameter,
    height: photoDiameter,
    borderRadius: photoDiameter / 2,
  };

  return (
    <View style={[styles.wrap, { width: outerBox, height: outerBox }]}>
      <View style={[styles.inner, { width: outerBox, height: outerBox }]}>
        {uri ? (
          <Image
            source={{ uri }}
            style={photoStyle}
            contentFit="cover"
            transition={150}
            {...pulseImageListThumbProps}
          />
        ) : showPlaceholder ? (
          <View style={[styles.ph, photoStyle]}>
            <Ionicons name="person" size={Math.round(photoDiameter * 0.38)} color={colors.dark.textMuted} />
          </View>
        ) : null}
      </View>
      <Image
        source={RETRO_80S_BORDER_ASSET}
        style={[styles.ring, { width: outerBox, height: outerBox }]}
        contentFit="contain"
        pointerEvents="none"
        {...pulseImageListThumbProps}
      />
      {animate ? (
        <Retro80sBorderFx
          box={outerBox}
          photoDiameter={photoDiameter}
          active
          innerOpeningFrac={innerFrac}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    backgroundColor: 'transparent',
  },
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 4,
    backgroundColor: 'transparent',
  },
  ph: {
    backgroundColor: 'rgba(14,8,42,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
