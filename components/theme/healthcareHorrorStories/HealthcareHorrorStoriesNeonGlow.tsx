import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { HealthcareHorrorStoriesBloodDrip } from './HealthcareHorrorStoriesBloodDrip';
import { HealthcareHorrorStoriesCardEkgBaseline } from './HealthcareHorrorStoriesCardEkgBaseline';
import { HealthcareHorrorStoriesCornerPulseCard } from './HealthcareHorrorStoriesCornerPulseCard';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: string;
  accentColor?: string;
  borderRadius?: number;
  variant?: 'pill' | 'cta' | 'card';
  active?: boolean;
};

const USE_NATIVE = Platform.OS !== 'web';
const CRIMSON = '#D81E3A';
const MEDICAL_GREEN = '#42B892';

function startHeartbeatLoop(pulse: Animated.Value, restMs: number) {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.4, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.92, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.36, duration: restMs, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE }),
    ]),
  );
}

/**
 * Horror premium glow — crimson heartbeat pills, corner-pulse cards (no retro perimeter sweep).
 */
export function HealthcareHorrorStoriesNeonGlow({
  children,
  style,
  glowColor = MEDICAL_GREEN,
  accentColor = CRIMSON,
  borderRadius = 999,
  variant = 'pill',
  active = true,
}: Props) {
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0.45)).current;
  const [box, setBox] = useState({ w: 0, h: 0 });

  const onLayout = useCallback((w: number, h: number) => {
    if (w < 8 || h < 8) return;
    const rw = Math.round(w);
    const rh = Math.round(h);
    setBox((prev) => (prev.w !== rw || prev.h !== rh ? { w: rw, h: rh } : prev));
  }, []);

  const selectedPill = variant === 'pill' && active;

  useEffect(() => {
    if (!active || reduceMotion || variant === 'card') {
      pulse.setValue(0.55);
      return;
    }
    const loop = selectedPill
      ? startHeartbeatLoop(pulse, 880)
      : Animated.loop(
          Animated.sequence([
            Animated.timing(pulse, {
              toValue: 0.72,
              duration: 3200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: USE_NATIVE,
            }),
            Animated.timing(pulse, {
              toValue: 0.34,
              duration: 3200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: USE_NATIVE,
            }),
          ]),
        );
    loop.start();
    return () => loop.stop();
  }, [active, pulse, reduceMotion, selectedPill, variant]);

  const ringColor = selectedPill ? accentColor : glowColor;
  const intensity = selectedPill ? 0.68 : variant === 'cta' ? 0.48 : 0.34;

  return (
    <View
      style={[styles.wrap, { borderRadius }, style]}
      collapsable={false}
      onLayout={
        variant === 'card'
          ? (e) => onLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)
          : undefined
      }
    >
      {variant === 'card' ? (
        <>
          {active && box.w > 8 && box.h > 8 ? (
            <>
              <HealthcareHorrorStoriesCornerPulseCard
                width={box.w}
                height={box.h}
                borderRadius={borderRadius}
              />
              <HealthcareHorrorStoriesCardEkgBaseline width={box.w} height={box.h} />
              <HealthcareHorrorStoriesBloodDrip width={box.w} height={box.h} />
            </>
          ) : null}
        </>
      ) : !reduceMotion && active ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glowRing,
            {
              borderRadius,
              borderColor: ringColor,
              shadowColor: ringColor,
              opacity: Animated.multiply(pulse, intensity),
            },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  glowRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1.5,
    shadowOpacity: 0.55,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
});
