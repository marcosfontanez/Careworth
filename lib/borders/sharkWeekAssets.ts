import type { ImageSourcePropType } from 'react-native';

import {
  SHARK_WEEK_AVATAR_FRAC,
  SHARK_WEEK_REF_BOX,
  sharkWeekAvatarPlacement,
} from '@/lib/borders/sharkWeekConfig';

export {
  SHARK_WEEK_AVATAR_FRAC,
  SHARK_WEEK_AVATAR_OFFSET_Y_FRAC,
  SHARK_WEEK_INNER_OPENING_FRAC,
  SHARK_WEEK_REF_BOX,
  sharkWeekAvatarPlacement,
  sharkWeekOuterBoxFromPhoto,
  sharkWeekIntensityFromMotion,
  isSharkWeekFrameSlug,
  isSharkWeekShopSlug,
  PULSE_SHARK_WEEK_FRAME_SLUG,
  SHOP_SLUG_SHARK_WEEK_2026,
} from '@/lib/borders/sharkWeekConfig';

/** Transparent PNG layers for the Shark Week collectible border. */
export const sharkWeekAssets = {
  baseFrame: require('@/assets/borders/shark-week/shark_week_base_frame.png'),
  sharkRestingHead: require('@/assets/borders/shark-week/shark_resting_head.png'),
  sharkAttackHead: require('@/assets/borders/shark-week/shark_attack_open_mouth.png'),
  innerTeethArch: require('@/assets/borders/shark-week/shark_inner_teeth_arch.png'),
  leftWaveAccent: require('@/assets/borders/shark-week/shark_left_wave_accent.png'),
  rightWaveAccent: require('@/assets/borders/shark-week/shark_right_wave_accent.png'),
  bottomCrest: require('@/assets/borders/shark-week/shark_week_bottom_crest.png'),
  impactBurst: require('@/assets/borders/shark-week/shark_blue_impact_burst.png'),
} satisfies Record<string, ImageSourcePropType>;

export type SharkWeekIntensity = 'low' | 'medium' | 'high';

/** Full loop: ~2.4s attack + ~3.4s idle hold. */
export const SHARK_WEEK_FULL_CYCLE_MS = 5800;

/** Attack sequence — deliberate premium cadence. */
export const SHARK_WEEK_ATTACK_START = 700 / SHARK_WEEK_FULL_CYCLE_MS;
export const SHARK_WEEK_ATTACK_END = 3100 / SHARK_WEEK_FULL_CYCLE_MS;

export type SharkWeekLayerLayout = {
  width: number;
  height: number;
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
};

export type SharkWeekLayouts = {
  container: { width: number; height: number };
  avatar: SharkWeekLayerLayout & { borderRadius: number };
  baseFrame: SharkWeekLayerLayout;
  restingHead: SharkWeekLayerLayout;
  attackHead: SharkWeekLayerLayout;
  teethArch: SharkWeekLayerLayout;
  leftWave: SharkWeekLayerLayout;
  rightWave: SharkWeekLayerLayout;
  bottomCrest: SharkWeekLayerLayout;
  impactBurst: SharkWeekLayerLayout;
};

/** Absolute layer rects — tune here after re-exporting art. */
export function sharkWeekLayouts(size: number): SharkWeekLayouts {
  const avatar = sharkWeekAvatarPlacement(size);

  return {
    container: { width: size, height: size },
    avatar: {
      width: avatar.size,
      height: avatar.size,
      top: avatar.top,
      left: avatar.left,
      borderRadius: avatar.borderRadius,
    },
    baseFrame: { width: size, height: size, top: 0, left: 0 },
    restingHead: {
      width: size * 0.7,
      height: size * 0.33,
      top: size * -0.03,
      left: size * 0.15,
    },
    attackHead: {
      width: size * 0.76,
      height: size * 0.46,
      top: size * -0.08,
      left: size * 0.12,
    },
    teethArch: {
      width: size * 0.5,
      height: size * 0.12,
      /** Sits on the frame’s inner top rim — not over the face at idle. */
      top: avatar.top - size * 0.038,
      left: size * 0.25,
    },
    leftWave: {
      width: size * 0.33,
      height: size * 0.7,
      left: size * -0.01,
      top: size * 0.12,
    },
    rightWave: {
      width: size * 0.33,
      height: size * 0.7,
      right: size * -0.01,
      top: size * 0.12,
    },
    bottomCrest: {
      width: size * 0.44,
      height: size * 0.21,
      bottom: size * 0.015,
      left: size * 0.28,
    },
    impactBurst: {
      width: size * 0.78,
      height: size * 0.78,
      top: size * -0.06,
      left: size * 0.11,
    },
  };
}

export type SharkWeekIntensityConfig = {
  maxAttackScale: number;
  maxRestScale: number;
  burstScale: number;
  moveMul: number;
  cycleMs: number;
  wavePulse: number;
  burstOpacity: number;
};

export function sharkWeekIntensityConfig(intensity: SharkWeekIntensity): SharkWeekIntensityConfig {
  switch (intensity) {
    case 'low':
      return {
        maxAttackScale: 1.12,
        maxRestScale: 1.08,
        burstScale: 0.92,
        moveMul: 0.65,
        cycleMs: Math.round(SHARK_WEEK_FULL_CYCLE_MS * 1.15),
        wavePulse: 1.04,
        burstOpacity: 0.78,
      };
    case 'high':
      return {
        maxAttackScale: 1.3,
        maxRestScale: 1.14,
        burstScale: 1.18,
        moveMul: 1.25,
        cycleMs: Math.round(SHARK_WEEK_FULL_CYCLE_MS * 1.08),
        wavePulse: 1.12,
        burstOpacity: 1,
      };
    default:
      return {
        maxAttackScale: 1.22,
        maxRestScale: 1.08,
        burstScale: 1.08,
        moveMul: 1.08,
        cycleMs: SHARK_WEEK_FULL_CYCLE_MS,
        wavePulse: 1.1,
        burstOpacity: 0.92,
      };
  }
}
