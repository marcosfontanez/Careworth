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

type Drip = {
  id: number;
  xFrac: number;
};

type Props = {
  width: number;
  height: number;
};

/**
 * Occasional crimson drip from card top edge — subtle horror accent, not constant.
 */
export function HealthcareHorrorStoriesBloodDrip({ width, height }: Props) {
  const reduceMotion = useReduceMotion();
  const [drips, setDrips] = useState<Drip[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const scheduleNext = useCallback(() => {
    if (reduceMotion || width < 40) return;
    const delay = 5000 + Math.random() * 8000;
    timerRef.current = setTimeout(() => {
      idRef.current += 1;
      setDrips((prev) => [...prev.slice(-2), { id: idRef.current, xFrac: 0.12 + Math.random() * 0.76 }]);
      scheduleNext();
    }, delay);
  }, [reduceMotion, width]);

  useEffect(() => {
    if (reduceMotion || width < 40) return;

    const firstDelay = 1800 + Math.random() * 2200;
    const firstTimer = setTimeout(() => {
      idRef.current += 1;
      setDrips((prev) => [...prev.slice(-2), { id: idRef.current, xFrac: 0.12 + Math.random() * 0.76 }]);
      scheduleNext();
    }, firstDelay);

    return () => {
      clearTimeout(firstTimer);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [reduceMotion, scheduleNext, width]);

  const removeDrip = useCallback((id: number) => {
    setDrips((prev) => prev.filter((d) => d.id !== id));
  }, []);

  if (reduceMotion || width < 40) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      {drips.map((drip) => (
        <DripParticle
          key={drip.id}
          id={drip.id}
          x={drip.xFrac * width}
          maxDrop={Math.min(height * 0.38, 88)}
          onDone={removeDrip}
        />
      ))}
    </View>
  );
}

function DripParticle({
  id,
  x,
  maxDrop,
  onDone,
}: {
  id: number;
  x: number;
  maxDrop: number;
  onDone: (id: number) => void;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(
      1,
      { duration: 1400 + Math.random() * 600, easing: Easing.in(Easing.quad) },
      (finished) => {
        if (finished) runOnJS(onDone)(id);
      },
    );
  }, [id, onDone, progress]);

  const style = useAnimatedStyle(() => ({
    opacity:
      progress.value < 0.1
        ? progress.value / 0.1
        : Math.max(0, 1 - (progress.value - 0.1) / 0.9) * 0.95,
    transform: [{ translateY: progress.value * maxDrop }],
  }));

  return (
    <Animated.View style={[styles.drip, { left: x - 3 }, style]}>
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
    zIndex: 20,
    elevation: 20,
    overflow: 'visible',
  },
  drip: {
    position: 'absolute',
    top: -1,
    width: 6,
    alignItems: 'center',
  },
  dripHead: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F0526E',
    shadowColor: '#D81E3A',
    shadowOpacity: 0.85,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    marginBottom: -1,
  },
  dripBody: {
    width: 4,
    height: 26,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
});
