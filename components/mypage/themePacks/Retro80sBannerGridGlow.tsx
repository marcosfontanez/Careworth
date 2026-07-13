import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const USE_NATIVE = Platform.OS !== 'web';

/** Synthwave road lines — bottom edge toward horizon vanishing point (~50%, 18% from zone top). */
const STREET_LINES = [
  { startX: 0.02, color: '#00E7FF', delay: 0 },
  { startX: 0.18, color: '#FF2D9A', delay: 0.18 },
  { startX: 0.34, color: '#00E7FF', delay: 0.36 },
  { startX: 0.5, color: '#C084FC', delay: 0.12 },
  { startX: 0.66, color: '#FF2D9A', delay: 0.28 },
  { startX: 0.82, color: '#00E7FF', delay: 0.44 },
  { startX: 0.98, color: '#FF2D9A', delay: 0.52 },
] as const;

const VANISH_X = 0.5;
const VANISH_Y = 0.14;

function StreetNeonRunner({
  startX,
  color,
  delay,
  reduceMotion,
  lineLen,
}: {
  startX: number;
  color: string;
  delay: number;
  reduceMotion: boolean;
  lineLen: number;
}) {
  const travel = useRef(new Animated.Value(0)).current;
  const dx = VANISH_X - startX;
  const dy = VANISH_Y - 1;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  useEffect(() => {
    if (reduceMotion) {
      travel.setValue(0.35);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay * 1400),
        Animated.timing(travel, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(travel, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, reduceMotion, travel]);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.streetPivot,
        { left: `${startX * 100}%` },
      ]}
    >
      <View
        style={[
          styles.streetTrack,
          {
            width: lineLen,
            transform: [
              { translateX: lineLen / 2 },
              { rotate: `${angleDeg}deg` },
              { translateX: -lineLen / 2 },
            ],
          },
        ]}
      >
        <View style={[styles.streetBase, { backgroundColor: `${color}55` }]} />
        <Animated.View
          style={[
            styles.streetRunner,
            {
              opacity: travel.interpolate({
                inputRange: [0, 0.15, 0.85, 1],
                outputRange: [0, 0.95, 0.95, 0],
              }),
              transform: [
                {
                  translateX: travel.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-lineLen * 0.1, lineLen * 0.88],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['transparent', color, '#FFFFFF', color, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </View>
  );
}

type Props = {
  /** Measured banner width — keeps perspective runners aligned at every size. */
  containerWidth: number;
};

/**
 * Animated neon pulses traveling **along the synthwave street grid** toward the horizon —
 * not a flat horizontal sweep across the banner.
 */
export function Retro80sBannerGridGlow({ containerWidth }: Props) {
  const reduceMotion = useReduceMotion();
  const lineLen = Math.max(containerWidth * 0.52, 72);
  const horizonPulse = useRef(new Animated.Value(0.4)).current;
  const sunPulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    if (reduceMotion) {
      horizonPulse.setValue(0.45);
      sunPulse.setValue(0.5);
      return;
    }
    const horizonLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(horizonPulse, {
          toValue: 0.78,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(horizonPulse, {
          toValue: 0.32,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    const sunLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sunPulse, {
          toValue: 0.88,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(sunPulse, {
          toValue: 0.42,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    horizonLoop.start();
    sunLoop.start();
    return () => {
      horizonLoop.stop();
      sunLoop.stop();
    };
  }, [horizonPulse, reduceMotion, sunPulse]);

  const streetLines = useMemo(() => STREET_LINES, []);

  if (reduceMotion) return null;

  return (
    <View style={styles.zone} pointerEvents="none">
      {streetLines.map((line) => (
        <StreetNeonRunner
          key={line.startX}
          startX={line.startX}
          color={line.color}
          delay={line.delay}
          reduceMotion={reduceMotion}
          lineLen={lineLen}
        />
      ))}
      <Animated.View style={[styles.horizonGlow, { opacity: horizonPulse }]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,45,154,0.42)', 'rgba(0,231,255,0.32)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.sunGlow, { opacity: sunPulse }]}>
        <LinearGradient
          colors={['rgba(255,120,200,0.55)', 'rgba(255,45,154,0.15)', 'transparent']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    ...StyleSheet.absoluteFillObject,
    top: '28%',
    zIndex: 2,
    overflow: 'hidden',
  },
  streetPivot: {
    position: 'absolute',
    bottom: 0,
    width: 0,
    height: 0,
  },
  streetTrack: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 2,
  },
  streetBase: {
    ...StyleSheet.absoluteFillObject,
    height: 1,
    top: 0.5,
    borderRadius: 1,
  },
  streetRunner: {
    position: 'absolute',
    top: -3,
    width: '26%',
    height: 7,
    borderRadius: 4,
    shadowColor: '#00E7FF',
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  horizonGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '6%',
    height: '32%',
  },
  sunGlow: {
    position: 'absolute',
    width: '36%',
    height: '38%',
    left: '32%',
    top: '-8%',
    borderRadius: 999,
  },
});
