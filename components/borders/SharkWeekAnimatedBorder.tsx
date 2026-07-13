import React, { memo, useEffect, useMemo } from 'react';
import {
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { useReduceMotion } from '@/hooks/useReduceMotion';
import {
  SHARK_WEEK_ATTACK_END,
  SHARK_WEEK_ATTACK_START,
  SHARK_WEEK_REF_BOX,
  sharkWeekAssets,
  sharkWeekIntensityConfig,
  sharkWeekLayouts,
  type SharkWeekIntensity,
  type SharkWeekLayerLayout,
} from '@/lib/borders/sharkWeekAssets';
import { colors } from '@/theme';

export type SharkWeekAnimatedBorderProps = {
  size?: number;
  avatarUri?: string | null;
  autoPlay?: boolean;
  loop?: boolean;
  intensity?: SharkWeekIntensity;
  reducedMotion?: boolean;
  showAvatar?: boolean;
  style?: ViewStyle;
  onAnimationComplete?: () => void;
};

type LayerProps = {
  source: ImageSourcePropType;
  layout: SharkWeekLayerLayout;
  animatedStyle?: StyleProp<ImageStyle>;
};

const AnimatedImage = Animated.Image;

/** Maps master cycle (0–1) to attack phase (0–1) during the chomp window only. */
function attackPhase(cycle: number): number {
  'worklet';
  if (cycle <= SHARK_WEEK_ATTACK_START) return 0;
  if (cycle >= SHARK_WEEK_ATTACK_END) return 0;
  return (cycle - SHARK_WEEK_ATTACK_START) / (SHARK_WEEK_ATTACK_END - SHARK_WEEK_ATTACK_START);
}

function Layer({ source, layout, animatedStyle }: LayerProps) {
  return (
    <AnimatedImage
      source={source}
      resizeMode="contain"
      style={[styles.layer, layout, animatedStyle]}
    />
  );
}

function SharkWeekAnimatedBorderInner({
  size = SHARK_WEEK_REF_BOX,
  avatarUri,
  autoPlay = true,
  loop = true,
  intensity = 'medium',
  reducedMotion: reducedMotionProp,
  showAvatar = true,
  style,
  onAnimationComplete,
}: SharkWeekAnimatedBorderProps) {
  const osReduceMotion = useReduceMotion();
  const motionReduced = reducedMotionProp ?? osReduceMotion;
  const intensityCfg = useMemo(() => sharkWeekIntensityConfig(intensity), [intensity]);
  const layouts = useMemo(() => sharkWeekLayouts(size), [size]);
  const px = size / SHARK_WEEK_REF_BOX;
  const move = intensityCfg.moveMul * px;

  const cycleProgress = useSharedValue(0);
  const idlePulse = useSharedValue(0);
  const shimmer = useSharedValue(0);

  useEffect(() => {
    if (motionReduced) {
      cycleProgress.value = 0;
      idlePulse.value = withRepeat(
        withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
      shimmer.value = withRepeat(
        withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      );
      return;
    }

    idlePulse.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    shimmer.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );

    if (!autoPlay) {
      cycleProgress.value = 0;
      return;
    }

    const finishOnce = (finished?: boolean) => {
      if (finished && onAnimationComplete) onAnimationComplete();
    };

    cycleProgress.value = 0;
    cycleProgress.value = withRepeat(
      withTiming(1, {
        duration: intensityCfg.cycleMs,
        easing: Easing.linear,
      }),
      loop ? -1 : 1,
      false,
      (finished) => {
        if (!loop) runOnJS(finishOnce)(finished);
      },
    );
  }, [
    autoPlay,
    cycleProgress,
    idlePulse,
    intensityCfg.cycleMs,
    loop,
    motionReduced,
    onAnimationComplete,
    shimmer,
  ]);

  const baseFrameStyle = useAnimatedStyle(() => {
    const breathe = interpolate(idlePulse.value, [0, 1], [0, 1]);
    const glow = interpolate(shimmer.value, [0, 1], [0.96, 1]);
    const attack = attackPhase(cycleProgress.value);
    const settlePulse =
      attack > 0.82
        ? interpolate(attack, [0.82, 0.92, 1], [1, 1.005, 1])
        : interpolate(breathe, [0, 1], [1, 1.005]);
    return {
      opacity: motionReduced ? interpolate(breathe, [0, 1], [0.94, 1]) : glow,
      transform: [{ scale: motionReduced ? 1 : settlePulse }],
    };
  });

  const restingHeadStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 1, transform: [] };

    const attack = attackPhase(cycleProgress.value);
    const translateY = interpolate(
      attack,
      [0, 0.2, 0.45, 0.65, 0.82, 1],
      [0, 6 * move, -30 * move, -42 * move, -8 * move, 0],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      attack,
      [0, 0.2, 0.45, 0.65, 0.82, 1],
      [1, 0.97, 1.08, intensityCfg.maxRestScale, 1.02, 1],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(attack, [0, 0.58, 0.72, 0.85, 1], [1, 1, 0, 0, 1], Extrapolation.CLAMP);
    const rotateZ = interpolate(attack, [0, 0.1, 0.16, 0.2], [0, -1, 1, 0], Extrapolation.CLAMP);
    const settleY =
      attack >= 0.82 ? interpolate(attack, [0.82, 0.9, 1], [0, -3 * move, 0], Extrapolation.CLAMP) : 0;
    const settleScale =
      attack >= 0.82 ? interpolate(attack, [0.82, 0.9, 1], [1, 1.015, 1], Extrapolation.CLAMP) : 1;

    return {
      opacity,
      transform: [
        { translateY: translateY + settleY },
        { scale: scale * settleScale },
        { rotate: `${rotateZ}deg` },
      ],
    };
  });

  const attackHeadStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 0, transform: [] };

    const attack = attackPhase(cycleProgress.value);
    const opacity = interpolate(
      attack,
      [0, 0.5, 0.58, 0.72, 0.85, 1],
      [0, 0, 1, 1, 0, 0],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      attack,
      [0.45, 0.65, 0.82, 1],
      [-30 * move, -42 * move, -8 * move, 0],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      attack,
      [0.45, 0.65, 0.82, 1],
      [1.08, intensityCfg.maxAttackScale, 1.02, 1],
      Extrapolation.CLAMP,
    );
    const translateX = interpolate(
      attack,
      [0.58, 0.62, 0.66, 0.7, 0.72],
      [0, -2 * move, 2 * move, -1 * move, 0],
      Extrapolation.CLAMP,
    );
    const rotateZ = interpolate(attack, [0.58, 0.62, 0.66, 0.7], [0, -1.5, 1.5, 0], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateY }, { translateX }, { scale }, { rotate: `${rotateZ}deg` }],
    };
  });

  const teethStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 0, transform: [] };

    const attack = attackPhase(cycleProgress.value);
    /** Hidden at idle — only pops in during rise/chomp so it never sits on the face. */
    const opacity = interpolate(
      attack,
      [0, 0.38, 0.48, 0.62, 0.78, 0.9, 1],
      [0, 0, 0.75, 1, 0.85, 0.15, 0],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      attack,
      [0, 0.45, 0.62, 0.82, 1],
      [0, -10 * move, 4 * move, 0, 0],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(attack, [0.48, 0.62, 0.82, 1], [0.92, 1.16, 1, 1], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateY }, { scaleX: scale }, { scaleY: scale }],
    };
  });

  const leftWaveStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 0.96, transform: [] };

    const attack = attackPhase(cycleProgress.value);
    const breathe = interpolate(idlePulse.value, [0, 1], [0, 1]);
    const idleScale = interpolate(breathe, [0, 1], [1, 1.018]);
    const attackScale = interpolate(
      attack,
      [0, 0.2, 0.45, 0.65, 0.82, 1],
      [1, 0.98, 1.04, intensityCfg.wavePulse, 1, 1],
      Extrapolation.CLAMP,
    );
    const translateX = interpolate(attack, [0, 0.2, 0.45, 0.65, 1], [0, 3 * move, -4 * move, -6 * move, 0], Extrapolation.CLAMP);
    const opacity = interpolate(attack, [0, 0.2, 0.65, 0.82, 1], [0.92, 0.98, 1, 0.94, 0.92], Extrapolation.CLAMP);
    const rotate = interpolate(attack, [0.45, 0.65, 0.82], [0, -2, 0], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateX }, { scale: idleScale * attackScale }, { rotate: `${rotate}deg` }],
    };
  });

  const rightWaveStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 0.96, transform: [] };

    const attack = attackPhase(cycleProgress.value);
    const breathe = interpolate(idlePulse.value, [0, 1], [0, 1]);
    const idleScale = interpolate(breathe, [0, 1], [1, 1.018]);
    const attackScale = interpolate(
      attack,
      [0, 0.2, 0.45, 0.65, 0.82, 1],
      [1, 0.98, 1.04, intensityCfg.wavePulse, 1, 1],
      Extrapolation.CLAMP,
    );
    const translateX = interpolate(attack, [0, 0.2, 0.45, 0.65, 1], [0, -3 * move, 4 * move, 6 * move, 0], Extrapolation.CLAMP);
    const opacity = interpolate(attack, [0, 0.2, 0.65, 0.82, 1], [0.92, 0.98, 1, 0.94, 0.92], Extrapolation.CLAMP);
    const rotate = interpolate(attack, [0.45, 0.65, 0.82], [0, 2, 0], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateX }, { scale: idleScale * attackScale }, { rotate: `${rotate}deg` }],
    };
  });

  const burstStyle = useAnimatedStyle(() => {
    if (motionReduced) return { opacity: 0, transform: [{ scale: 0 }] };

    const attack = attackPhase(cycleProgress.value);
    const opacity = interpolate(
      attack,
      [0, 0.58, 0.62, 0.66, 0.78, 1],
      [0, 0, intensityCfg.burstOpacity, intensityCfg.burstOpacity * 0.65, 0, 0],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      attack,
      [0.58, 0.62, 0.66, 0.78],
      [0.65, 1.12 * intensityCfg.burstScale, 1.08 * intensityCfg.burstScale, 1.35],
      Extrapolation.CLAMP,
    );

    return {
      opacity,
      transform: [{ scale }],
    };
  });

  const crestStyle = useAnimatedStyle(() => {
    const breathe = interpolate(idlePulse.value, [0, 1], [0, 1]);
    if (motionReduced) {
      return {
        opacity: interpolate(breathe, [0, 1], [0.94, 1]),
        transform: [{ scale: 1 }],
      };
    }

    const attack = attackPhase(cycleProgress.value);
    const shimmerPulse = interpolate(shimmer.value, [0, 1], [0.94, 1]);
    const chompScale = interpolate(attack, [0.58, 0.65, 0.82, 1], [1, 1.03, 1, 1], Extrapolation.CLAMP);

    return {
      opacity: shimmerPulse,
      transform: [{ scale: chompScale * interpolate(breathe, [0, 1], [1, 1.012]) }],
    };
  });

  const avatarStyle = useAnimatedStyle(() => {
    if (motionReduced || !showAvatar) return { transform: [{ scale: 1 }] };

    const attack = attackPhase(cycleProgress.value);
    const scale = interpolate(attack, [0.58, 0.62, 0.66, 0.72, 1], [1, 0.985, 0.985, 1, 1], Extrapolation.CLAMP);
    return { transform: [{ scale }] };
  });

  const avatarUriTrimmed = avatarUri?.trim() ?? '';

  return (
    <View style={[styles.root, layouts.container, style]}>
      {showAvatar ? (
        <Animated.View style={[styles.avatarWrap, layouts.avatar, avatarStyle]}>
          {avatarUriTrimmed ? (
            <Image
              source={{ uri: avatarUriTrimmed }}
              style={styles.avatarImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : (
            <LinearGradient
              colors={[colors.primary.teal, colors.primary.accentBlue]}
              style={styles.avatarImage}
            />
          )}
        </Animated.View>
      ) : null}

      <Layer source={sharkWeekAssets.baseFrame} layout={layouts.baseFrame} animatedStyle={baseFrameStyle} />
      <Layer source={sharkWeekAssets.leftWaveAccent} layout={layouts.leftWave} animatedStyle={leftWaveStyle} />
      <Layer source={sharkWeekAssets.rightWaveAccent} layout={layouts.rightWave} animatedStyle={rightWaveStyle} />
      <Layer
        source={sharkWeekAssets.sharkRestingHead}
        layout={layouts.restingHead}
        animatedStyle={restingHeadStyle}
      />
      <Layer source={sharkWeekAssets.sharkAttackHead} layout={layouts.attackHead} animatedStyle={attackHeadStyle} />
      <Layer source={sharkWeekAssets.innerTeethArch} layout={layouts.teethArch} animatedStyle={teethStyle} />
      <Layer source={sharkWeekAssets.impactBurst} layout={layouts.impactBurst} animatedStyle={burstStyle} />
      <Layer source={sharkWeekAssets.bottomCrest} layout={layouts.bottomCrest} animatedStyle={crestStyle} />
    </View>
  );
}

/**
 * Premium Shark Week collectible — layered PNG border with Reanimated chomp loop.
 *
 * Layer stack (back → front): avatar, base frame, waves, resting head, attack head,
 * teeth arch, impact burst, bottom crest.
 */
export const SharkWeekAnimatedBorder = memo(SharkWeekAnimatedBorderInner);

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    overflow: 'visible',
  },
  layer: {
    position: 'absolute',
  },
  avatarWrap: {
    position: 'absolute',
    overflow: 'hidden',
    zIndex: 0,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
});
