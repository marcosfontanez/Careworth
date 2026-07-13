import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  activeMonthlyLeaderboardRasterCollection,
  podiumPulseRingSource,
  podiumTierInnerOpeningFrac,
  podiumTierLayoutInnerOpeningMul,
  podiumTierPhotoOffsetYFrac,
  podiumTierPhotoScale,
  rasterRingOuterBoxSide,
} from '@/lib/pulseRingRasterAssets';
import { JuneLeaderboardBorderFx } from '@/components/profile/JuneLeaderboardBorderFx';
import { JulyLeaderboardBorderFx } from '@/components/profile/JulyLeaderboardBorderFx';
import { GoldFireworksBurst } from '@/components/profile/GoldFireworksBurst';
import type { PodiumRasterTier } from '@/lib/borders/podiumPrizeFrame';
import { avatarThumb } from '@/lib/storage';
import { colors } from '@/theme';
import { pulseImageListThumbProps } from '@/lib/pulseImage';

export type { PodiumRasterTier } from '@/lib/borders/podiumPrizeFrame';

type Props = {
  photoDiameter: number;
  prizeTier: PodiumRasterTier;
  avatarUrl?: string | null;
  /** Legacy non-June months: gold celebration burst. Ignored during June Solstice collection. */
  showFireworks?: boolean;
  /** Prize strip uses full motion; live podium can use lite on outer ranks to save GPU. */
  motionIntensity?: 'full' | 'lite';
};

const LEGACY_FIREWORKS_PALETTE: Record<PodiumRasterTier, string[]> = {
  gold: ['#FFF176', '#FF9100', '#FFEA00', '#FFFEF0', '#FFD700', '#FFFFFF'],
  silver: ['#E2E8F0', '#CBD5E1', '#F1F5F9', '#FFFFFF', '#94A3B8'],
  bronze: ['#FDBA74', '#FB923C', '#EA580C', '#FDE68A', '#FFF7ED'],
};

/**
 * Ornate podium PNG ring (transparent center) over a circular photo — matches
 * monthly leaderboard prizes shown on profiles.
 */
export const PodiumRasterRingStack = memo(function PodiumRasterRingStack({
  photoDiameter,
  prizeTier,
  avatarUrl,
  showFireworks,
  motionIntensity = 'full',
}: Props) {
  const raster = podiumPulseRingSource(prizeTier);
  if (!raster) return null;

  const innerFrac = podiumTierInnerOpeningFrac(prizeTier);
  const layoutMul = podiumTierLayoutInnerOpeningMul(prizeTier);
  const outerBox = rasterRingOuterBoxSide(photoDiameter, Math.min(0.92, innerFrac * layoutMul));
  const collection = activeMonthlyLeaderboardRasterCollection();
  const photoOffsetY = Math.round(outerBox * podiumTierPhotoOffsetYFrac(prizeTier));
  const photoScale = podiumTierPhotoScale(prizeTier);
  const solstice = collection === 'june-solstice';
  const julyIndependence = collection === 'july-independence';
  const uri = avatarUrl?.trim() ? avatarThumb(avatarUrl.trim(), Math.round(photoDiameter * 1.5)) : null;

  const photoStyle = {
    width: photoDiameter,
    height: photoDiameter,
    borderRadius: photoDiameter / 2,
    ...(photoOffsetY !== 0 || photoScale !== 1
      ? {
          transform: [
            ...(photoOffsetY !== 0 ? [{ translateY: photoOffsetY }] : []),
            ...(photoScale !== 1 ? [{ scale: photoScale }] : []),
          ] as const,
        }
      : null),
  };

  const showJuneFx = solstice;
  const showJulyFx = julyIndependence;
  const showLegacyGoldFireworks =
    !solstice && !julyIndependence && Boolean(showFireworks) && prizeTier === 'gold';
  const showLegacySilverBronzeSparkle =
    !solstice && !julyIndependence && (prizeTier === 'silver' || prizeTier === 'bronze');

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
        ) : (
          <View style={[styles.ph, photoStyle]}>
            <Ionicons name="person" size={Math.round(photoDiameter * 0.38)} color={colors.dark.textMuted} />
          </View>
        )}
      </View>
      {showJuneFx ? (
        <JuneLeaderboardBorderFx box={outerBox} tier={prizeTier} active intensity={motionIntensity} />
      ) : null}
      {showJulyFx ? (
        <JulyLeaderboardBorderFx box={outerBox} tier={prizeTier} active intensity={motionIntensity} />
      ) : null}
      {showLegacyGoldFireworks ? (
        <GoldFireworksBurst
          ringDiameter={outerBox}
          tier="gold"
          sparkColors={LEGACY_FIREWORKS_PALETTE.gold}
        />
      ) : null}
      {showLegacySilverBronzeSparkle ? (
        <GoldFireworksBurst
          ringDiameter={outerBox}
          tier={prizeTier === 'silver' ? 'silver' : 'bronze'}
          sparkColors={LEGACY_FIREWORKS_PALETTE[prizeTier]}
        />
      ) : null}
      <Image
        source={raster}
        style={[styles.ring, { width: outerBox, height: outerBox }]}
        contentFit="contain"
        pointerEvents="none"
        {...pulseImageListThumbProps}
      />
    </View>
  );
});

/** Prize border tier for global monthly ranks 1–5 (2nd & 3rd share silver; 4th & 5th bronze). */
export function prizeFrameTierForMonthlyRank(rank: number): PodiumRasterTier | null {
  if (rank === 1) return 'gold';
  if (rank === 2 || rank === 3) return 'silver';
  if (rank === 4 || rank === 5) return 'bronze';
  return null;
}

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
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
});
