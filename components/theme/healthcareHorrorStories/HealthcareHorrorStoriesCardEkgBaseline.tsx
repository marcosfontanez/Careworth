import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  width: number;
  height: number;
};

/** Faint scrolling EKG baseline along the bottom inner edge of horror cards. */
export function HealthcareHorrorStoriesCardEkgBaseline({ width, height }: Props) {
  const reduceMotion = useReduceMotion();
  const dashOffset = useSharedValue(0);
  const stripH = Math.min(14, height * 0.12);
  const y = height - stripH - 2;

  useEffect(() => {
    if (reduceMotion || width < 48 || height < 40) return;
    dashOffset.value = 0;
    dashOffset.value = withRepeat(
      withTiming(120, { duration: 4800, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(dashOffset);
  }, [dashOffset, height, reduceMotion, width]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
  }));

  if (reduceMotion || width < 48 || height < 40) return null;

  const d = buildBaselinePath(width, y, stripH);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 9, overflow: 'hidden' }]}>
      <Svg width={width} height={height}>
        <AnimatedPath
          animatedProps={animatedProps}
          d={d}
          stroke="#42B892"
          strokeWidth={1.25}
          fill="none"
          opacity={0.22}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="18 42"
        />
      </Svg>
    </View>
  );
}

function buildBaselinePath(w: number, y: number, amp: number): string {
  const beats = Math.max(4, Math.floor(w / 72));
  let d = `M 0 ${y}`;
  for (let i = 1; i <= beats; i++) {
    const x = (w * i) / beats;
    const prev = (w * (i - 1)) / beats;
    const mid = prev + (x - prev) * 0.45;
    d += ` L ${mid} ${y}`;
    d += ` L ${mid + (x - prev) * 0.08} ${y - amp * 0.2}`;
    d += ` L ${mid + (x - prev) * 0.12} ${y - amp}`;
    d += ` L ${mid + (x - prev) * 0.18} ${y + amp * 0.35}`;
    d += ` L ${mid + (x - prev) * 0.22} ${y}`;
    d += ` L ${x} ${y}`;
  }
  return d;
}
