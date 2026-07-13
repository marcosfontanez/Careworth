import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type CornerSide = 'left' | 'right';

type ActiveDrip = {
  id: number;
  side: CornerSide;
};

type Props = {
  size: number;
};

/**
 * Alternating bottom-corner drips on the horror raster border — left then right, never together.
 */
export function HealthcareHorrorStoriesBorderBloodDrip({ size }: Props) {
  const reduceMotion = useReduceMotion();
  const [active, setActive] = useState<ActiveDrip | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);
  const nextSideRef = useRef<CornerSide>('left');

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleDrip = useCallback(
    (side: CornerSide, delayMs: number) => {
      if (reduceMotion || size < 40) return;
      clearTimer();
      timerRef.current = setTimeout(() => {
        idRef.current += 1;
        setActive({ id: idRef.current, side });
      }, delayMs);
    },
    [clearTimer, reduceMotion, size],
  );

  const onDripDone = useCallback(
    (finishedSide: CornerSide) => {
      setActive(null);
      const next: CornerSide = finishedSide === 'left' ? 'right' : 'left';
      nextSideRef.current = next;
      scheduleDrip(next, 2600 + Math.random() * 1800);
    },
    [scheduleDrip],
  );

  useEffect(() => {
    if (reduceMotion || size < 40) return;
    nextSideRef.current = 'left';
    scheduleDrip('left', 2000 + Math.random() * 1600);
    return clearTimer;
  }, [clearTimer, reduceMotion, scheduleDrip, size]);

  if (reduceMotion || size < 40 || !active) return null;

  const x = active.side === 'left' ? size * 0.13 : size * 0.87;
  const anchorTop = size * 0.84;
  const maxDrop = Math.min(size * 0.16, 22);

  return (
    <View pointerEvents="none" style={[styles.layer, { width: size, height: size }]}>
      <BorderDripParticle
        key={active.id}
        side={active.side}
        x={x}
        anchorTop={anchorTop}
        maxDrop={maxDrop}
        onDone={onDripDone}
      />
    </View>
  );
}

function BorderDripParticle({
  side,
  x,
  anchorTop,
  maxDrop,
  onDone,
}: {
  side: CornerSide;
  x: number;
  anchorTop: number;
  maxDrop: number;
  onDone: (finishedSide: CornerSide) => void;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(
      1,
      { duration: 1200 + Math.random() * 400, easing: Easing.in(Easing.quad) },
      (finished) => {
        if (finished) runOnJS(onDone)(side);
      },
    );
  }, [onDone, progress, side]);

  const style = useAnimatedStyle(() => ({
    opacity:
      progress.value < 0.12
        ? progress.value / 0.12
        : Math.max(0, 1 - (progress.value - 0.12) / 0.88) * 0.9,
    transform: [{ translateY: progress.value * maxDrop }],
  }));

  return (
    <Animated.View style={[styles.drip, { left: x - 2.5, top: anchorTop }, style]}>
      <View style={styles.dripHead} />
      <LinearGradient
        colors={['#F0526E', '#D81E3A', '#7F1530', 'rgba(127,21,48,0)']}
        locations={[0, 0.35, 0.72, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.dripBody}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 18,
    elevation: 18,
    overflow: 'visible',
  },
  drip: {
    position: 'absolute',
    width: 5,
    alignItems: 'center',
  },
  dripHead: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F0526E',
    shadowColor: '#D81E3A',
    shadowOpacity: 0.8,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 0 },
    marginBottom: -1,
  },
  dripBody: {
    width: 3,
    height: 18,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
});
