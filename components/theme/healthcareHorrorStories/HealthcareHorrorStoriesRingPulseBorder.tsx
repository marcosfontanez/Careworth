import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  size: number;
  strokeWidth?: number;
  radius?: number;
};

const MEDICAL_GREEN = '#42B892';

/**
 * Avatar ring monitor FX — green heartbeat breathe + occasional flatline only.
 * Red alarm strobes live on the raster sirens via EmergencyLights.
 */
export function HealthcareHorrorStoriesRingPulseBorder({
  size,
  strokeWidth = 2.5,
  radius,
}: Props) {
  const reduceMotion = useReduceMotion();
  const pulse = useSharedValue(0.35);
  const flatline = useSharedValue(0);
  const r = radius ?? size / 2;

  useEffect(() => {
    if (reduceMotion || size < 28) return;

    pulse.value = withRepeat(
      withSequence(
        withTiming(0.92, { duration: 180, easing: Easing.out(Easing.quad) }),
        withTiming(0.38, { duration: 140, easing: Easing.in(Easing.quad) }),
        withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
        withTiming(0.32, { duration: 920, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    flatline.value = withRepeat(
      withSequence(
        withDelay(9000 + Math.random() * 6000, withTiming(0, { duration: 1 })),
        withTiming(1, { duration: 380, easing: Easing.linear }),
        withTiming(0, { duration: 120, easing: Easing.out(Easing.quad) }),
        withTiming(1.15, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    return () => {
      cancelAnimation(pulse);
      cancelAnimation(flatline);
    };
  }, [flatline, pulse, reduceMotion, size]);

  const ringStyle = useAnimatedStyle(() => {
    const flat = flatline.value;
    const alive = 1 - flat * 0.82;
    return {
      opacity: (0.28 + pulse.value * 0.58) * alive,
      transform: [{ scale: 0.985 + pulse.value * 0.025 * alive }],
    };
  });

  const flatlineStyle = useAnimatedStyle(() => ({
    opacity: flatline.value * 0.9,
  }));

  if (reduceMotion || size < 28) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { width: size, height: size, borderRadius: r }]}>
      <Animated.View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: r,
            borderWidth: strokeWidth,
            borderColor: MEDICAL_GREEN,
          },
          ringStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.flatline,
          {
            width: size * 0.42,
            top: size * 0.5 - 1,
            left: size * 0.29,
          },
          flatlineStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'visible',
  },
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  flatline: {
    position: 'absolute',
    height: 2,
    backgroundColor: MEDICAL_GREEN,
    borderRadius: 1,
    shadowColor: MEDICAL_GREEN,
    shadowOpacity: 0.8,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});
