import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function roundedRectPerimeter(width: number, height: number, cornerRadius: number): number {
  const r = Math.min(cornerRadius, width / 2, height / 2);
  if (width <= 0 || height <= 0) return 0;
  return 2 * (width + height - 2 * r) + 2 * Math.PI * r;
}

const SPARK_DURATION_MS = 3600;
const DEFAULT_STROKE_W = 3.25;

let gradCounter = 0;
function nextGradId(): string {
  gradCounter += 1;
  return `horrorTravel_${gradCounter}`;
}

type Props = {
  width: number;
  height: number;
  borderRadius: number;
  variant?: 'rect' | 'circle';
  strokeWidth?: number;
  circleRadius?: number;
  showFaintTrack?: boolean;
  motionActive?: boolean;
  reducedMotionSupport?: boolean;
};

/** Traveling ICU cyan / emergency crimson highlight for horror premium surfaces. */
export function HealthcareHorrorStoriesTravelingBorder({
  width,
  height,
  borderRadius,
  variant = 'rect',
  strokeWidth = DEFAULT_STROKE_W,
  circleRadius,
  showFaintTrack = true,
  motionActive = true,
  reducedMotionSupport = true,
}: Props) {
  const reduceMotion = useReduceMotion();
  const gradId = useMemo(() => nextGradId(), []);
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    if (reducedMotionSupport && Platform.OS !== 'web') {
      AccessibilityInfo.isReduceMotionEnabled?.()
        .then((v) => {
          if (alive) setSystemReduceMotion(Boolean(v));
        })
        .catch(() => {});
      const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
        setSystemReduceMotion(Boolean(v));
      });
      return () => {
        alive = false;
        sub?.remove?.();
      };
    }
    return () => {
      alive = false;
    };
  }, [reducedMotionSupport]);

  const effectiveReduceMotion = reduceMotion || systemReduceMotion;

  const { innerW, innerH, rx, perimeter, circleR, cx, cy } = useMemo(() => {
    const iw = Math.max(0, width - strokeWidth);
    const ih = Math.max(0, height - strokeWidth);
    const r = Math.min(borderRadius, iw / 2, ih / 2);
    const cR = circleRadius ?? Math.min(iw, ih) / 2;
    return {
      innerW: iw,
      innerH: ih,
      rx: r,
      perimeter: variant === 'circle' ? 2 * Math.PI * cR : roundedRectPerimeter(iw, ih, r),
      circleR: cR,
      cx: width / 2,
      cy: height / 2,
    };
  }, [width, height, borderRadius, strokeWidth, variant, circleRadius]);

  const dashTravel = useMemo(() => {
    if (perimeter <= 0) return { spark: 1, gap: 1 };
    const spark = Math.max(28, Math.min(variant === 'circle' ? 72 : 96, perimeter * 0.16));
    const gap = Math.max(0, perimeter - spark);
    return { spark, gap };
  }, [perimeter, variant]);

  const dashOffset = useSharedValue(0);

  useEffect(() => {
    if (!motionActive || effectiveReduceMotion || perimeter <= 0) {
      cancelAnimation(dashOffset);
      dashOffset.value = 0;
      return;
    }
    dashOffset.value = 0;
    dashOffset.value = withRepeat(
      withTiming(perimeter, { duration: SPARK_DURATION_MS, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(dashOffset);
  }, [motionActive, effectiveReduceMotion, perimeter, dashOffset]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: -dashOffset.value,
  }));

  if (effectiveReduceMotion || width < 8 || height < 8 || perimeter <= 0) return null;

  const faintStroke = variant === 'circle' ? 'rgba(77,235,255,0.28)' : 'rgba(216,30,58,0.18)';

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 12 }]} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#4DEBFF" stopOpacity="0.45" />
            <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="0.55" stopColor="#10D6C5" stopOpacity="1" />
            <Stop offset="0.75" stopColor="#D81E3A" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#4DEBFF" stopOpacity="0.5" />
          </LinearGradient>
        </Defs>
        {variant === 'circle' ? (
          <>
            {showFaintTrack ? (
              <Circle
                cx={cx}
                cy={cy}
                r={circleR}
                fill="none"
                stroke={faintStroke}
                strokeWidth={strokeWidth * 0.55}
              />
            ) : null}
            <AnimatedCircle
              animatedProps={animatedProps}
              cx={cx}
              cy={cy}
              r={circleR}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${dashTravel.spark} ${dashTravel.gap}`}
            />
          </>
        ) : (
          <>
            {showFaintTrack ? (
              <Rect
                x={strokeWidth / 2}
                y={strokeWidth / 2}
                width={innerW}
                height={innerH}
                rx={rx}
                ry={rx}
                fill="none"
                stroke={faintStroke}
                strokeWidth={strokeWidth * 0.55}
              />
            ) : null}
            <AnimatedRect
              animatedProps={animatedProps}
              x={strokeWidth / 2}
              y={strokeWidth / 2}
              width={innerW}
              height={innerH}
              rx={rx}
              ry={rx}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${dashTravel.spark} ${dashTravel.gap}`}
            />
          </>
        )}
      </Svg>
    </View>
  );
}
