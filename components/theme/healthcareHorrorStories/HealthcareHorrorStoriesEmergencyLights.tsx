import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type BeaconSpec = {
  id: string;
  xFrac: number;
  yFrac: number;
  rFrac: number;
  delay: number;
};

/** Only the upper-left / upper-right alarm bells on the raster frame. */
const BEACONS: BeaconSpec[] = [
  { id: 'siren-left', xFrac: 0.21, yFrac: 0.245, rFrac: 0.065, delay: 0 },
  { id: 'siren-right', xFrac: 0.79, yFrac: 0.245, rFrac: 0.065, delay: 480 },
];

type Props = {
  size: number;
};

/**
 * Emergency strobe overlays aligned to the horror border art — sirens/panels flash on/off.
 */
export function HealthcareHorrorStoriesEmergencyLights({ size }: Props) {
  const reduceMotion = useReduceMotion();

  if (reduceMotion || size < 40) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 6 }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient id="horrorEmergencyRed" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F0526E" stopOpacity="0.95" />
            <Stop offset="0.45" stopColor="#D81E3A" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#D81E3A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {BEACONS.map((beacon) => (
          <EmergencyBeacon key={beacon.id} size={size} beacon={beacon} />
        ))}
      </Svg>
    </View>
  );
}

function EmergencyBeacon({ size, beacon }: { size: number; beacon: BeaconSpec }) {
  const flash = useSharedValue(0.12);
  const cx = size * beacon.xFrac;
  const cy = size * beacon.yFrac;
  const r = size * beacon.rFrac;

  useEffect(() => {
    flash.value = withDelay(
      beacon.delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0.08, { duration: 260, easing: Easing.in(Easing.quad) }),
          withTiming(0.92, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(0.06, { duration: 820, easing: Easing.linear }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(flash);
  }, [beacon.delay, flash]);

  const animatedProps = useAnimatedProps(() => ({
    opacity: flash.value,
  }));

  return (
    <AnimatedCircle
      animatedProps={animatedProps}
      cx={cx}
      cy={cy}
      r={r}
      fill="url(#horrorEmergencyRed)"
    />
  );
}
