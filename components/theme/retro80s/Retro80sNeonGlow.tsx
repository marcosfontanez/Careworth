import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Outer glow color — cyan default. */
  glowColor?: string;
  /** Secondary sweep color — magenta default. */
  accentColor?: string;
  borderRadius?: number;
  /** `pill` = subtle pulse; `cta` = stronger sweep; `card` = ambient shimmer. */
  variant?: 'pill' | 'cta' | 'card';
  active?: boolean;
};

const USE_NATIVE = Platform.OS !== 'web';

/**
 * Subtle synthwave glow — slow pulse / edge light. Disabled when reduce-motion is on.
 */
export function Retro80sNeonGlow({
  children,
  style,
  glowColor = '#00E7FF',
  accentColor = '#FF2D9A',
  borderRadius = 999,
  variant = 'pill',
  active = true,
}: Props) {
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0.45)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active || reduceMotion) {
      pulse.setValue(0.55);
      sweep.setValue(0);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: variant === 'cta' ? 2200 : 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: variant === 'cta' ? 2200 : 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    const sweepLoop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: variant === 'card' ? 9000 : 6500,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      }),
    );
    pulseLoop.start();
    if (variant !== 'pill') sweepLoop.start();
    return () => {
      pulseLoop.stop();
      sweepLoop.stop();
    };
  }, [active, reduceMotion, pulse, sweep, variant]);

  const glowOpacity = reduceMotion || !active ? 0.5 : pulse;
  const intensity = variant === 'cta' ? 0.55 : variant === 'card' ? 0.38 : 0.42;

  return (
    <View style={[styles.wrap, { borderRadius }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowRing,
          {
            borderRadius,
            borderColor: glowColor,
            opacity: Animated.multiply(glowOpacity, intensity),
          },
        ]}
      />
      {variant !== 'pill' && !reduceMotion && active ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sweep,
            {
              borderRadius,
              opacity: sweep.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, 0.55, 0.15] }),
              transform: [
                {
                  translateX: sweep.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-24, 24],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['transparent', accentColor, glowColor, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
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
    shadowColor: '#00E7FF',
    shadowOpacity: 0.55,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  sweep: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
});
