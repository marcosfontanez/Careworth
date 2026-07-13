import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
  HEALTHCARE_HORROR_STORIES_BORDER_ASSET,
} from '@/lib/customization/packAssetCatalog';
import { HealthcareHorrorStoriesBorderFx } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesBorderFx';
import { rasterRingOuterBoxSide } from '@/lib/pulseRingRasterAssets';
import { avatarThumb } from '@/lib/storage';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { colors } from '@/theme';

type Props = {
  photoDiameter: number;
  avatarUrl?: string | null;
  showPlaceholder?: boolean;
  animate?: boolean;
};

export const HealthcareHorrorStoriesRasterBorderRing = memo(function HealthcareHorrorStoriesRasterBorderRing({
  photoDiameter,
  avatarUrl,
  showPlaceholder = true,
  animate = true,
}: Props) {
  const innerFrac = RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC;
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
        source={HEALTHCARE_HORROR_STORIES_BORDER_ASSET}
        style={[styles.ring, { width: outerBox, height: outerBox }]}
        contentFit="contain"
        pointerEvents="none"
        {...pulseImageListThumbProps}
      />
      {animate ? (
        <HealthcareHorrorStoriesBorderFx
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
  wrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  inner: { alignItems: 'center', justifyContent: 'center' },
  ph: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,18,35,0.92)',
  },
  ring: { position: 'absolute', left: 0, top: 0 },
});
