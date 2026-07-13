import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import type { PodiumRasterTier } from '@/lib/borders/podiumPrizeFrame';

const USE_NATIVE = Platform.OS !== 'web';
const MIN_BOX = 36;

type Props = {
  box: number;
  tier: PodiumRasterTier;
  active?: boolean;
  intensity?: 'full' | 'lite';
};

type EmberSpec = {
  /** Radial angle from vertical up (radians). */
  angle: number;
  drift: number;
  thickness: number;
  streakLen: number;
  color: string;
  cascade: boolean;
  /** 0–1 through the fall phase when a mini burst fires. */
  cascadeAt: number;
};

const GOLD_COLORS = ['#FF3B30', '#FFFFFF', '#2563EB', '#FFD700', '#F97316', '#FFF7ED', '#60A5FA'];
const SILVER_COLORS = ['#F8FAFC', '#BFDBFE', '#FFFFFF', '#93C5FD', '#E2E8F0'];
const BRONZE_COLORS = ['#FB923C', '#FDE68A', '#FFFFFF', '#F97316', '#FDBA74'];

function tierPalette(tier: PodiumRasterTier): string[] {
  if (tier === 'silver') return SILVER_COLORS;
  if (tier === 'bronze') return BRONZE_COLORS;
  return GOLD_COLORS;
}

function shellTiming(tier: PodiumRasterTier, intensity: 'full' | 'lite') {
  const slow = tier === 'gold' ? 1 : tier === 'silver' ? 0.92 : 0.85;
  const liteMul = intensity === 'lite' ? 1.12 : 1;
  return {
    riseMs: Math.round(780 * slow * liteMul),
    burstMs: Math.round(220 * slow),
    fallMs: Math.round((tier === 'gold' ? 2800 : 2400) * slow),
    pauseMs: Math.round((tier === 'gold' ? 3200 : 3800) * liteMul),
    emberCount: tier === 'gold' ? (intensity === 'full' ? 28 : 18) : tier === 'silver' ? 20 : 16,
    burstRayCount: tier === 'gold' ? (intensity === 'full' ? 14 : 10) : 10,
    shellCount: tier === 'gold' && intensity === 'full' ? 2 : 1,
  };
}

/** How high the shell climbs before the burst (fraction of box). */
function riseHeightFrac(_box: number, _launchX: number): number {
  return 0.1;
}

function buildEmbers(count: number, colors: string[]): EmberSpec[] {
  const cascadeSlots = Math.max(3, Math.floor(count * 0.38));
  const cascadeIndices = new Set<number>();
  while (cascadeIndices.size < cascadeSlots) {
    cascadeIndices.add(Math.floor(Math.random() * count));
  }

  return Array.from({ length: count }, (_, i) => {
    const arm = (Math.PI * 0.92 * (i + 0.5)) / count;
    const jitter = (Math.random() - 0.5) * 0.07;
    return {
      angle: Math.max(0.04, arm + jitter),
      drift: 0.62 + Math.random() * 0.42,
      thickness: 1.2 + Math.random() * 1.6,
      streakLen: 3.5 + Math.random() * 5.5,
      color: colors[i % colors.length]!,
      cascade: cascadeIndices.has(i),
      cascadeAt: 0.34 + Math.random() * 0.38,
    };
  });
}

function emberOffsetAt(t: number, box: number, spec: EmberSpec): { x: number; y: number } {
  const spread = box * 0.34 * spec.drift;
  const cosA = Math.cos(spec.angle);
  const sinA = Math.sin(spec.angle);
  const apexLift = -box * riseHeightFrac(box, 0);

  const translateX =
    t <= 0.2
      ? cosA * spread * 0.52 * (t / 0.2)
      : cosA * spread * (0.52 + ((t - 0.2) / 0.8) * 0.48);

  let translateY: number;
  if (t <= 0.16) {
    translateY = apexLift - sinA * spread * 0.32 * (t / 0.16);
  } else if (t <= 0.4) {
    const u = (t - 0.16) / 0.24;
    const y0 = apexLift - sinA * spread * 0.32;
    const y1 = apexLift + box * 0.025;
    translateY = y0 + (y1 - y0) * u;
  } else {
    const u = (t - 0.4) / 0.6;
    translateY = apexLift + box * 0.025 + box * 0.36 * u;
  }

  return { x: translateX, y: translateY };
}

function useCycleLoop(cycleDelayMs: number, totalCycleMs: number) {
  const cycle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(cycleDelayMs),
        Animated.timing(cycle, {
          toValue: 1,
          duration: totalCycleMs,
          easing: Easing.linear,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(cycle, { toValue: 0, duration: 0, useNativeDriver: USE_NATIVE }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      cycle.setValue(0);
    };
  }, [cycle, cycleDelayMs, totalCycleMs]);

  return cycle;
}

/** Small rising shell before the burst. */
function RisingShell({
  box,
  launchX,
  launchY,
  riseMs,
  cycleDelayMs,
  totalCycleMs,
  color,
}: {
  box: number;
  launchX: number;
  launchY: number;
  riseMs: number;
  cycleDelayMs: number;
  totalCycleMs: number;
  color: string;
}) {
  const cycle = useCycleLoop(cycleDelayMs, totalCycleMs);
  const riseEnd = riseMs / totalCycleMs;
  const riseFrac = riseHeightFrac(box, launchX);

  const headSize = Math.max(3, box * 0.026);
  const trailH = Math.max(6, box * 0.07);

  const visible = cycle.interpolate({
    inputRange: [0, 0.01, riseEnd * 0.95, riseEnd, 1],
    outputRange: [0, 1, 1, 0, 0],
  });
  const lift = cycle.interpolate({
    inputRange: [0, riseEnd],
    outputRange: [0, -box * riseFrac],
    extrapolate: 'clamp',
  });
  const trailScale = cycle.interpolate({
    inputRange: [0, riseEnd * 0.5, riseEnd],
    outputRange: [0.3, 0.75, 1],
    extrapolate: 'clamp',
  });

  return (
    <>
      <Animated.View
        style={{
          position: 'absolute',
          left: launchX - headSize / 2,
          top: launchY - trailH,
          width: headSize * 0.55,
          height: trailH,
          borderRadius: headSize,
          backgroundColor: color,
          opacity: Animated.multiply(visible, 0.42),
          transform: [{ translateY: lift }, { scaleY: trailScale }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: launchX - headSize / 2,
          top: launchY - headSize / 2,
          width: headSize,
          height: headSize,
          borderRadius: headSize / 2,
          backgroundColor: '#FFFEF0',
          opacity: visible,
          transform: [{ translateY: lift }],
          shadowColor: color,
          shadowOpacity: 0.95,
          shadowRadius: headSize * 2,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </>
  );
}

/** Single radial streak for star-burst pops. */
function BurstRay({
  box,
  centerX,
  centerY,
  angleDeg,
  rayLen,
  thickness,
  color,
  burstStart,
  burstEnd,
  cycle,
  delayFrac = 0,
}: {
  box: number;
  centerX: number;
  centerY: number;
  angleDeg: number;
  rayLen: number;
  thickness: number;
  color: string;
  burstStart: number;
  burstEnd: number;
  cycle: Animated.Value;
  delayFrac?: number;
}) {
  const span = burstEnd - burstStart;
  const start = burstStart + span * delayFrac;
  const mid = start + span * 0.22;
  const end = burstEnd;

  const opacity = cycle.interpolate({
    inputRange: [start, mid, end, 1],
    outputRange: [0, 0.95, 0, 0],
    extrapolate: 'clamp',
  });
  const scale = cycle.interpolate({
    inputRange: [start, end],
    outputRange: [0.08, 1],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: centerX - rayLen / 2,
        top: centerY - thickness / 2,
        width: rayLen,
        height: thickness,
        borderRadius: thickness,
        backgroundColor: color,
        opacity,
        transform: [{ rotate: `${angleDeg}deg` }, { scaleX: scale }],
        shadowColor: color,
        shadowOpacity: 0.85,
        shadowRadius: thickness * 2.2,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

/** Primary star burst at apex — radial streaks, not a flat circle. */
function StarBurstPop({
  box,
  apexX,
  apexY,
  riseMs,
  burstMs,
  rayCount,
  cycleDelayMs,
  totalCycleMs,
  tint,
  accentColors,
}: {
  box: number;
  apexX: number;
  apexY: number;
  riseMs: number;
  burstMs: number;
  rayCount: number;
  cycleDelayMs: number;
  totalCycleMs: number;
  tint: string;
  accentColors: string[];
}) {
  const cycle = useCycleLoop(cycleDelayMs, totalCycleMs);
  const burstStart = riseMs / totalCycleMs;
  const burstEnd = (riseMs + burstMs) / totalCycleMs;
  const coreSize = Math.max(6, box * 0.045);

  const coreOpacity = cycle.interpolate({
    inputRange: [burstStart, burstStart + (burstEnd - burstStart) * 0.2, burstEnd, 1],
    outputRange: [0, 0.75, 0, 0],
    extrapolate: 'clamp',
  });
  const coreScale = cycle.interpolate({
    inputRange: [burstStart, burstEnd],
    outputRange: [0.2, 1.15],
    extrapolate: 'clamp',
  });

  const rays = useMemo(
    () =>
      Array.from({ length: rayCount }, (_, i) => {
        const base = (360 / rayCount) * i;
        const wobble = (Math.random() - 0.5) * 14;
        return {
          angleDeg: base + wobble,
          len: box * (0.07 + Math.random() * 0.055),
          thickness: Math.max(1.2, box * 0.007 + Math.random() * box * 0.004),
          color: accentColors[i % accentColors.length]!,
          delayFrac: Math.random() * 0.12,
        };
      }),
    [rayCount, box, accentColors],
  );

  return (
    <>
      <Animated.View
        style={{
          position: 'absolute',
          left: apexX - coreSize / 2,
          top: apexY - coreSize / 2,
          width: coreSize,
          height: coreSize,
          borderRadius: coreSize / 2,
          backgroundColor: tint,
          opacity: coreOpacity,
          transform: [{ scale: coreScale }],
        }}
      />
      {rays.map((ray, i) => (
        <BurstRay
          key={i}
          box={box}
          centerX={apexX}
          centerY={apexY}
          angleDeg={ray.angleDeg}
          rayLen={ray.len}
          thickness={ray.thickness}
          color={ray.color}
          burstStart={burstStart}
          burstEnd={burstEnd}
          cycle={cycle}
          delayFrac={ray.delayFrac}
        />
      ))}
    </>
  );
}

function FallingSpark({
  box,
  spec,
  launchX,
  launchY,
  riseMs,
  fallMs,
  cycleDelayMs,
  totalCycleMs,
}: {
  box: number;
  spec: EmberSpec;
  launchX: number;
  launchY: number;
  riseMs: number;
  fallMs: number;
  cycleDelayMs: number;
  totalCycleMs: number;
}) {
  const cycle = useCycleLoop(cycleDelayMs, totalCycleMs);
  const fallStart = riseMs / totalCycleMs;
  const fallEnd = (riseMs + fallMs) / totalCycleMs;
  const rotateDeg = (spec.angle * 180) / Math.PI - 90;

  const fallT = cycle.interpolate({
    inputRange: [fallStart, fallEnd, 1],
    outputRange: [0, 1, 1],
    extrapolate: 'clamp',
  });

  const { x: endX, y: endY } = emberOffsetAt(1, box, spec);
  const translateX = fallT.interpolate({
    inputRange: [0, 0.2, 0.4, 1],
    outputRange: [0, emberOffsetAt(0.2, box, spec).x, emberOffsetAt(0.4, box, spec).x, endX],
  });
  const translateY = fallT.interpolate({
    inputRange: [0, 0.16, 0.4, 1],
    outputRange: [
      emberOffsetAt(0, box, spec).y,
      emberOffsetAt(0.16, box, spec).y,
      emberOffsetAt(0.4, box, spec).y,
      endY,
    ],
  });
  const opacity = fallT.interpolate({
    inputRange: [0, 0.06, 0.3, 0.65, 1],
    outputRange: [0, 1, 0.9, 0.42, 0],
  });
  const scale = fallT.interpolate({
    inputRange: [0, 0.12, 0.5, 1],
    outputRange: [0.15, 1.08, 0.78, 0.28],
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: launchX - spec.streakLen / 2,
        top: launchY - spec.thickness / 2,
        width: spec.streakLen,
        height: spec.thickness,
        borderRadius: spec.thickness,
        backgroundColor: spec.color,
        opacity,
        transform: [{ translateX }, { translateY }, { rotate: `${rotateDeg}deg` }, { scale }],
        shadowColor: spec.color,
        shadowOpacity: 0.88,
        shadowRadius: spec.thickness * 2.5,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

/** Mini star burst mid-fall — waterfall sparkle cascade. */
function CascadeSparkBurst({
  box,
  spec,
  launchX,
  launchY,
  riseMs,
  fallMs,
  cycleDelayMs,
  totalCycleMs,
}: {
  box: number;
  spec: EmberSpec;
  launchX: number;
  launchY: number;
  riseMs: number;
  fallMs: number;
  cycleDelayMs: number;
  totalCycleMs: number;
}) {
  const cycle = useCycleLoop(cycleDelayMs, totalCycleMs);
  const fallStart = riseMs / totalCycleMs;
  const fallEnd = (riseMs + fallMs) / totalCycleMs;
  const cascadeCycle = fallStart + (fallEnd - fallStart) * spec.cascadeAt;
  const cascadeEnd = Math.min(fallEnd - 0.02, cascadeCycle + (fallEnd - fallStart) * 0.14);

  const anchor = emberOffsetAt(spec.cascadeAt, box, spec);
  const anchorX = launchX + anchor.x;
  const anchorY = launchY + anchor.y;

  const miniRays = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        angleDeg: (360 / 6) * i + (Math.random() - 0.5) * 22,
        len: box * (0.028 + Math.random() * 0.022),
        thickness: Math.max(1, box * 0.005),
        color: i % 2 === 0 ? spec.color : '#FFFEF5',
        delayFrac: Math.random() * 0.15,
      })),
    [box, spec.color],
  );

  return (
    <>
      {miniRays.map((ray, i) => (
        <BurstRay
          key={i}
          box={box}
          centerX={anchorX}
          centerY={anchorY}
          angleDeg={ray.angleDeg}
          rayLen={ray.len}
          thickness={ray.thickness}
          color={ray.color}
          burstStart={cascadeCycle}
          burstEnd={cascadeEnd}
          cycle={cycle}
          delayFrac={ray.delayFrac}
        />
      ))}
    </>
  );
}

function FireworkShell({
  box,
  tier,
  intensity,
  offsetXFrac,
  cycleDelayMs,
}: {
  box: number;
  tier: PodiumRasterTier;
  intensity: 'full' | 'lite';
  offsetXFrac: number;
  cycleDelayMs: number;
}) {
  const timing = shellTiming(tier, intensity);
  const totalCycleMs = timing.riseMs + timing.burstMs + timing.fallMs + timing.pauseMs;
  const colors = tierPalette(tier);
  const embers = useMemo(() => buildEmbers(timing.emberCount, colors), [timing.emberCount, colors]);

  const launchX = box * (0.5 + offsetXFrac);
  const launchY = Math.max(6, box * 0.06);
  const apexY = launchY - box * riseHeightFrac(box, launchX);
  const burstTint =
    tier === 'gold' ? 'rgba(255,245,210,0.88)' : tier === 'silver' ? 'rgba(240,249,255,0.85)' : 'rgba(255,237,213,0.88)';
  const shellColor = tier === 'gold' ? '#FFD700' : tier === 'silver' ? '#BFDBFE' : '#FB923C';

  return (
    <>
      <RisingShell
        box={box}
        launchX={launchX}
        launchY={launchY}
        riseMs={timing.riseMs}
        cycleDelayMs={cycleDelayMs}
        totalCycleMs={totalCycleMs}
        color={shellColor}
      />
      <StarBurstPop
        box={box}
        apexX={launchX}
        apexY={apexY}
        riseMs={timing.riseMs}
        burstMs={timing.burstMs}
        rayCount={timing.burstRayCount}
        cycleDelayMs={cycleDelayMs}
        totalCycleMs={totalCycleMs}
        tint={burstTint}
        accentColors={colors}
      />
      {embers.map((spec, i) => (
        <React.Fragment key={`spark-${i}`}>
          <FallingSpark
            box={box}
            spec={spec}
            launchX={launchX}
            launchY={launchY}
            riseMs={timing.riseMs}
            fallMs={timing.fallMs}
            cycleDelayMs={cycleDelayMs}
            totalCycleMs={totalCycleMs}
          />
          {spec.cascade ? (
            <CascadeSparkBurst
              box={box}
              spec={spec}
              launchX={launchX}
              launchY={launchY}
              riseMs={timing.riseMs}
              fallMs={timing.fallMs}
              cycleDelayMs={cycleDelayMs}
              totalCycleMs={totalCycleMs}
            />
          ) : null}
        </React.Fragment>
      ))}
    </>
  );
}

/**
 * July 2026 Independence leaderboard — realistic firework cadence:
 * shell lifts from the frame crown → star burst → streak embers drift down
 * with occasional mid-air cascades → pause.
 */
export function JulyLeaderboardBorderFx({
  box,
  tier,
  active = true,
  intensity = 'full',
}: Props) {
  const [reduceMotion, setReduceMotion] = React.useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  const timing = shellTiming(tier, intensity);
  const totalCycleMs = timing.riseMs + timing.burstMs + timing.fallMs + timing.pauseMs;

  if (!active || reduceMotion || box < MIN_BOX) return null;

  return (
    <View style={styles.layer} pointerEvents="none">
      <FireworkShell box={box} tier={tier} intensity={intensity} offsetXFrac={0} cycleDelayMs={0} />
      {timing.shellCount > 1 ? (
        <FireworkShell
          box={box}
          tier={tier}
          intensity={intensity}
          offsetXFrac={-0.14}
          cycleDelayMs={Math.round(totalCycleMs * 0.48)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    overflow: 'visible',
  },
});
