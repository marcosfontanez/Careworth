import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  containerWidth: number;
  containerHeight?: number;
};

/** Build an ECG trace along a perspective line (hallway wall receding into depth). */
function buildWallEcgPath(
  w: number,
  h: number,
  startXFrac: number,
  startYFrac: number,
  endXFrac: number,
  endYFrac: number,
  amplitude: number,
): string {
  const x0 = w * startXFrac;
  const y0 = h * startYFrac;
  const x1 = w * endXFrac;
  const y1 = h * endYFrac;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;

  const beats = 5;
  let d = `M ${x0} ${y0}`;
  for (let i = 1; i <= beats; i++) {
    const t = i / beats;
    const bx = x0 + dx * t;
    const by = y0 + dy * t;
    const narrow = 1 - t * 0.35;
    const a = amplitude * narrow;
    d += ` L ${bx - (dx / beats) * 0.35} ${by - (dy / beats) * 0.35}`;
    d += ` L ${bx + px * a * 0.15} ${by + py * a * 0.15}`;
    d += ` L ${bx + px * a} ${by + py * a}`;
    d += ` L ${bx - px * a * 1.4} ${by - py * a * 1.4}`;
    d += ` L ${bx + px * a * 0.2} ${by + py * a * 0.2}`;
    d += ` L ${bx} ${by}`;
  }
  d += ` L ${x1} ${y1}`;
  return d;
}

type WallTrace = {
  id: string;
  d: string;
  stroke: string;
  width: number;
  opacity: number;
  duration: number;
};

/**
 * ICU monitor traces on hallway walls — perspective lines receding down the corridor
 * (not a generic horizontal strip across the banner).
 */
export function HealthcareHorrorStoriesBannerEcgGlow({
  containerWidth,
  containerHeight = 120,
}: Props) {
  const reduceMotion = useReduceMotion();
  const h = Math.max(containerHeight, 80);
  const w = containerWidth;

  const traces = useMemo<WallTrace[]>(
    () => [
      {
        id: 'right-primary',
        d: buildWallEcgPath(w, h, 0.94, 0.14, 0.52, 0.88, 9),
        stroke: '#42B892',
        width: 2,
        opacity: 0.92,
        duration: 5200,
      },
      {
        id: 'right-secondary',
        d: buildWallEcgPath(w, h, 0.88, 0.18, 0.48, 0.9, 7),
        stroke: '#2E8F6E',
        width: 1.5,
        opacity: 0.55,
        duration: 6400,
      },
      {
        id: 'left-faint',
        d: buildWallEcgPath(w, h, 0.08, 0.22, 0.38, 0.82, 5),
        stroke: '#42B892',
        width: 1.25,
        opacity: 0.28,
        duration: 7800,
      },
    ],
    [w, h],
  );

  if (reduceMotion || w < 48) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <LinearGradient id="horrorEcgFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#42B892" stopOpacity="0.15" />
            <Stop offset="0.35" stopColor="#42B892" stopOpacity="1" />
            <Stop offset="1" stopColor="#2E8F6E" stopOpacity="0.35" />
          </LinearGradient>
        </Defs>
        {traces.map((trace) => (
          <WallEcgTrace key={trace.id} trace={trace} reduceMotion={reduceMotion} />
        ))}
      </Svg>
      <ExpoLinearGradient
        colors={['rgba(5,10,8,0.42)', 'transparent']}
        style={styles.vignetteTop}
        pointerEvents="none"
      />
      <View style={styles.vignetteBottom} pointerEvents="none" />
    </View>
  );
}

function WallEcgTrace({ trace, reduceMotion }: { trace: WallTrace; reduceMotion: boolean }) {
  const dashOffset = useSharedValue(0);
  const pathLen = 900;

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(dashOffset);
      dashOffset.value = 0;
      return;
    }
    dashOffset.value = 0;
    dashOffset.value = withRepeat(
      withTiming(pathLen, { duration: trace.duration, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(dashOffset);
  }, [dashOffset, reduceMotion, trace.duration, pathLen]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
  }));

  return (
    <AnimatedPath
      animatedProps={animatedProps}
      d={trace.d}
      stroke={trace.stroke}
      strokeWidth={trace.width}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={trace.opacity}
      strokeDasharray={`${pathLen * 0.22} ${pathLen * 0.78}`}
    />
  );
}

const styles = StyleSheet.create({
  vignetteTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
  },
  vignetteBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '40%',
    backgroundColor: 'rgba(216,30,58,0.06)',
  },
});
