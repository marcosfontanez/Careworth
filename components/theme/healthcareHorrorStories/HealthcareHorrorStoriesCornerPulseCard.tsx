import React, { useEffect, useMemo, useState } from 'react';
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
  type SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  width: number;
  height: number;
  borderRadius: number;
};

type CornerKey = 'tl' | 'tr' | 'bl' | 'br';

const CORNER_SIZE = 22;
const CORNER_KEYS: CornerKey[] = ['tl', 'tr', 'bl', 'br'];

/**
 * Horror card treatment — pulsing corner lights + occasional vitals-alert corner flash.
 */
export function HealthcareHorrorStoriesCornerPulseCard({
  width,
  height,
  borderRadius,
}: Props) {
  const reduceMotion = useReduceMotion();
  const r = Math.min(borderRadius, CORNER_SIZE);
  const [alertCorner, setAlertCorner] = useState<CornerKey | null>(null);

  const glowA = useSharedValue(0.35);
  const glowB = useSharedValue(0.5);
  const glowC = useSharedValue(0.42);
  const glowD = useSharedValue(0.48);

  useEffect(() => {
    if (reduceMotion || width < 8 || height < 8) return;

    const pulse = (sv: SharedValue<number>, delay: number) => {
      sv.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.28, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        ),
      );
    };

    pulse(glowA, 0);
    pulse(glowB, 420);
    pulse(glowC, 840);
    pulse(glowD, 260);

    return () => {
      cancelAnimation(glowA);
      cancelAnimation(glowB);
      cancelAnimation(glowC);
      cancelAnimation(glowD);
    };
  }, [glowA, glowB, glowC, glowD, height, reduceMotion, width]);

  useEffect(() => {
    if (reduceMotion || width < 48) {
      setAlertCorner(null);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      const delay = 8000 + Math.random() * 7000;
      timer = setTimeout(() => {
        const pick = CORNER_KEYS[Math.floor(Math.random() * CORNER_KEYS.length)];
        setAlertCorner(pick);
        timer = setTimeout(() => {
          setAlertCorner(null);
          schedule();
        }, 1600);
      }, delay);
    };
    schedule();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [reduceMotion, width]);

  const corners = useMemo(
    () => [
      { key: 'tl' as const, sv: glowA, top: 0, left: 0, start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
      { key: 'tr' as const, sv: glowB, top: 0, right: 0, start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
      { key: 'bl' as const, sv: glowC, bottom: 0, left: 0, start: { x: 0, y: 1 }, end: { x: 1, y: 0 } },
      { key: 'br' as const, sv: glowD, bottom: 0, right: 0, start: { x: 1, y: 1 }, end: { x: 0, y: 0 } },
    ],
    [glowA, glowB, glowC, glowD],
  );

  if (reduceMotion || width < 8 || height < 8) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 11 }]}>
      <View
        style={[
          styles.frame,
          {
            width,
            height,
            borderRadius: r,
            borderColor: 'rgba(66,184,146,0.22)',
          },
        ]}
      />
      {corners.map((corner) => {
        const isAlert = alertCorner === corner.key;
        return (
          <CornerGlow
            key={corner.key}
            shared={corner.sv}
            primary={isAlert ? '#D81E3A' : '#42B892'}
            secondary={isAlert ? '#F0526E' : '#2E8F6E'}
            radius={r}
            position={corner}
            boosted={isAlert}
          />
        );
      })}
    </View>
  );
}

function CornerGlow({
  shared,
  primary,
  secondary,
  radius,
  position,
  boosted = false,
}: {
  shared: SharedValue<number>;
  primary: string;
  secondary: string;
  radius: number;
  boosted?: boolean;
  position: {
    key: string;
    top?: number;
    left?: number;
    right?: number;
    bottom?: number;
    start: { x: number; y: number };
    end: { x: number; y: number };
  };
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: (boosted ? 0.45 : 0.25) + shared.value * (boosted ? 0.55 : 0.75),
    transform: [{ scale: 0.88 + shared.value * (boosted ? 0.24 : 0.18) }],
  }));

  return (
    <Animated.View
      style={[
        styles.corner,
        {
          width: CORNER_SIZE,
          height: CORNER_SIZE,
          borderTopLeftRadius: position.key === 'tl' ? radius : 0,
          borderTopRightRadius: position.key === 'tr' ? radius : 0,
          borderBottomLeftRadius: position.key === 'bl' ? radius : 0,
          borderBottomRightRadius: position.key === 'br' ? radius : 0,
          top: position.top,
          left: position.left,
          right: position.right,
          bottom: position.bottom,
        },
        animatedStyle,
      ]}
    >
      <LinearGradient
        colors={[`${primary}CC`, `${secondary}55`, 'transparent']}
        start={position.start}
        end={position.end}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderWidth: 1,
  },
  corner: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
