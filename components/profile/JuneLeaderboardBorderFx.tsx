import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import type { PodiumRasterTier } from '@/lib/borders/podiumPrizeFrame';

const USE_NATIVE = Platform.OS !== 'web';
const MIN_BOX = 32;

type Props = {
  box: number;
  tier: PodiumRasterTier;
  active?: boolean;
  intensity?: 'full' | 'lite';
};

/**
 * June 2026 leaderboard borders — premium tier motion for the prize showcase.
 * Gold: solar corona + crown comets · Silver: aurora + starfield · Bronze: ember crown
 */
export function JuneLeaderboardBorderFx({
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

  if (!active || reduceMotion || box < MIN_BOX) return null;

  return (
    <View style={styles.layer} pointerEvents="none">
      {tier === 'gold' ? <GoldSolarCorona box={box} intensity={intensity} /> : null}
      {tier === 'silver' ? <SilverAuroraField box={box} intensity={intensity} /> : null}
      {tier === 'bronze' ? <BronzeEmberCrown box={box} intensity={intensity} /> : null}
    </View>
  );
}

function GoldSolarCorona({ box, intensity }: { box: number; intensity: 'full' | 'lite' }) {
  const comets = useMemo(
    () =>
      (intensity === 'full'
        ? [
            { start: 0, duration: 2200, color: '#FFF176', trail: '#FFD54F' },
            { start: 45, duration: 2800, color: '#FFEA00', trail: '#FF9100' },
            { start: 120, duration: 2600, color: '#FFE082', trail: '#FFF59D' },
            { start: 200, duration: 3100, color: '#FFD740', trail: '#FFC400' },
            { start: 280, duration: 2400, color: '#FFF8E1', trail: '#FFB300' },
            { start: 330, duration: 2900, color: '#FFECB3', trail: '#FFE082' },
          ]
        : [
            { start: 0, duration: 2600, color: '#FFF176', trail: '#FFD54F' },
            { start: 120, duration: 3000, color: '#FFEA00', trail: '#FF9100' },
            { start: 240, duration: 2800, color: '#FFE082', trail: '#FFF59D' },
          ]),
    [intensity],
  );

  return (
    <>
      <RingBreathGlow box={box} color="#FFD54F" maxOpacity={0.55} />
      <RotatingShimmerArc box={box} color="#FFEA00" durationMs={3400} arcDegrees={110} />
      <RotatingShimmerArc box={box} color="#FFF59D" durationMs={5200} arcDegrees={70} reverse />
      <CrownSparkBurst box={box} colors={['#FFEA00', '#FFF176', '#FFFFFF']} count={intensity === 'full' ? 8 : 5} />
      {comets.map((spec, i) => (
        <OrbitingComet key={i} box={box} {...spec} headScale={intensity === 'full' ? 1.15 : 1} />
      ))}
      <RingTwinkles
        box={box}
        colors={['#FFF59D', '#FFEA00', '#FFFFFF']}
        count={intensity === 'full' ? 10 : 6}
      />
    </>
  );
}

function SilverAuroraField({ box, intensity }: { box: number; intensity: 'full' | 'lite' }) {
  const skaters = useMemo(
    () =>
      (intensity === 'full'
        ? [
            { start: 15, duration: 3600, color: '#E0F7FA', trail: '#80DEEA' },
            { start: 95, duration: 4200, color: '#B3E5FC', trail: '#4FC3F7' },
            { start: 175, duration: 3900, color: '#E1F5FE', trail: '#81D4FA' },
            { start: 255, duration: 4500, color: '#F0F9FF', trail: '#7DD3FC' },
            { start: 310, duration: 4100, color: '#BAE6FD', trail: '#38BDF8' },
          ]
        : [
            { start: 20, duration: 4200, color: '#E0F7FA', trail: '#80DEEA' },
            { start: 160, duration: 4800, color: '#B3E5FC', trail: '#4FC3F7' },
            { start: 280, duration: 4400, color: '#F0F9FF', trail: '#7DD3FC' },
          ]),
    [intensity],
  );

  return (
    <>
      <RingBreathGlow box={box} color="#7DD3FC" maxOpacity={0.45} />
      <AuroraSweep box={box} />
      <MoonbeamSway box={box} offsetX={-box * 0.1} heightScale={1.2} />
      <MoonbeamSway box={box} offsetX={box * 0.1} phaseMs={700} heightScale={1.15} />
      <MoonbeamSway box={box} offsetX={0} phaseMs={350} heightScale={0.85} />
      {skaters.map((spec, i) => (
        <OrbitingComet key={i} box={box} {...spec} headScale={0.95} trailLength={4} />
      ))}
      <RingTwinkles
        box={box}
        colors={['#F0F9FF', '#BAE6FD', '#FFFFFF', '#E0F2FE']}
        count={intensity === 'full' ? 12 : 7}
      />
      <FloatingGems box={box} colors={['#BAE6FD', '#F0F9FF', '#7DD3FC', '#E0F2FE']} />
    </>
  );
}

function BronzeEmberCrown({ box, intensity }: { box: number; intensity: 'full' | 'lite' }) {
  const orbitEmbers = useMemo(
    () =>
      Array.from({ length: intensity === 'full' ? 6 : 4 }, (_, i) => ({
        start: i * (360 / (intensity === 'full' ? 6 : 4)),
        duration: 2800 + i * 420,
        color: i % 2 === 0 ? '#FB923C' : '#FDE68A',
        trail: i % 2 === 0 ? '#EA580C' : '#FDBA74',
      })),
    [intensity],
  );

  const pops = useMemo(() => {
    const angles =
      intensity === 'full'
        ? [0, 25, 55, 90, 125, 160, 200, 235, 270, 305, 340, 15]
        : [200, 245, 270, 295, 320, 160, 35];
    return angles.map((deg, i) => ({
      deg,
      delay: i * (intensity === 'full' ? 220 : 320),
      color: i % 3 === 0 ? '#FB923C' : i % 3 === 1 ? '#FDE68A' : '#F97316',
    }));
  }, [intensity]);

  return (
    <>
      <RingBreathGlow box={box} color="#FB923C" maxOpacity={0.5} />
      <RotatingShimmerArc box={box} color="#FDBA74" durationMs={4000} arcDegrees={140} />
      {orbitEmbers.map((spec, i) => (
        <OrbitingComet key={`orbit-${i}`} box={box} {...spec} headScale={1.05} trailLength={3} />
      ))}
      {pops.map((p, i) => (
        <EmberPop key={`pop-${i}`} box={box} angleDeg={p.deg} delayMs={p.delay} color={p.color} />
      ))}
      <RingTwinkles box={box} colors={['#FDE68A', '#FB923C', '#FFF7ED']} count={intensity === 'full' ? 8 : 5} />
    </>
  );
}

function RingBreathGlow({
  box,
  color,
  maxOpacity = 0.4,
}: {
  box: number;
  color: string;
  maxOpacity?: number;
}) {
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      breath.setValue(0);
    };
  }, [breath]);

  const scale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.1] });
  const opacity = breath.interpolate({ inputRange: [0, 1], outputRange: [maxOpacity * 0.35, maxOpacity] });
  const side = box * 0.9;
  const inset = (box - side) / 2;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: inset,
        top: inset,
        width: side,
        height: side,
        borderRadius: side / 2,
        borderWidth: Math.max(2, box * 0.018),
        borderColor: color,
        opacity,
        transform: [{ scale }],
        shadowColor: color,
        shadowOpacity: 0.95,
        shadowRadius: box * 0.14,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

function RotatingShimmerArc({
  box,
  color,
  durationMs,
  arcDegrees = 90,
  reverse = false,
}: {
  box: number;
  color: string;
  durationMs: number;
  arcDegrees?: number;
  reverse?: boolean;
}) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      spin.setValue(0);
    };
  }, [spin, durationMs]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? ['360deg', '0deg'] : ['0deg', '360deg'],
  });

  const stroke = Math.max(2, box * 0.016);
  const r = box * 0.46;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: box,
        height: box,
        transform: [{ rotate }],
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: box / 2 - stroke / 2,
          top: box / 2 - r,
          width: stroke,
          height: r * 0.35,
          borderRadius: stroke,
          backgroundColor: color,
          opacity: 0.85,
          shadowColor: color,
          shadowOpacity: 1,
          shadowRadius: stroke * 4,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: box / 2 - stroke / 2,
          top: box / 2 - r * 0.65,
          width: stroke,
          height: r * 0.22,
          borderRadius: stroke,
          backgroundColor: color,
          opacity: 0.55,
          transform: [{ rotate: `${arcDegrees * 0.35}deg` }, { translateY: -r * 0.08 }],
        }}
      />
    </Animated.View>
  );
}

function OrbitingComet({
  box,
  start,
  duration,
  color,
  trail,
  headScale = 1,
  trailLength = 5,
}: {
  box: number;
  start: number;
  duration: number;
  color: string;
  trail: string;
  headScale?: number;
  trailLength?: number;
}) {
  const t = useRef(new Animated.Value(0)).current;
  const r = box * 0.44;
  const headW = Math.max(5, box * 0.028) * headScale;
  const headH = Math.max(10, box * 0.048) * headScale;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      t.setValue(0);
    };
  }, [t, duration]);

  const spin = t.interpolate({
    inputRange: [0, 1],
    outputRange: [`${start}deg`, `${start + 360}deg`],
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: box,
        height: box,
        transform: [{ rotate: spin }],
      }}
    >
      {Array.from({ length: trailLength }, (_, i) => {
        const fade = 1 - i / (trailLength + 0.5);
        const trailH = headH * (0.35 + fade * 0.45);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: box / 2 - headW * 0.45,
              top: box / 2 - r - headH - i * (headH * 0.22),
              width: headW * (0.55 + fade * 0.35),
              height: trailH,
              borderRadius: headW,
              backgroundColor: trail,
              opacity: 0.25 + fade * 0.55,
            }}
          />
        );
      })}
      <View
        style={{
          position: 'absolute',
          left: box / 2 - headW / 2,
          top: box / 2 - r - headH,
          width: headW,
          height: headH,
          borderRadius: headW * 0.85,
          backgroundColor: color,
          shadowColor: color,
          shadowOpacity: 1,
          shadowRadius: headH * 1.4,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </Animated.View>
  );
}

function CrownSparkBurst({
  box,
  colors,
  count,
}: {
  box: number;
  colors: string[];
  count: number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.delay(400),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [pulse]);

  const specs = useMemo(() => {
    const cx = box / 2;
    const top = box * 0.04;
    return Array.from({ length: count }, (_, i) => {
      const spread = (count - 1) / 2;
      const offset = (i - spread) * (box * 0.07);
      return {
        left: cx + offset - 2,
        top,
        color: colors[i % colors.length]!,
        delay: i * 60,
      };
    });
  }, [box, colors, count]);

  return (
    <>
      {specs.map((spec, i) => (
        <CrownSpark key={i} spec={spec} pulse={pulse} />
      ))}
    </>
  );
}

function CrownSpark({
  spec,
  pulse,
}: {
  spec: { left: number; top: number; color: string; delay: number };
  pulse: Animated.Value;
}) {
  const scale = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 1.35, 0.5] });
  const opacity = pulse.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 0.15] });
  const lift = pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spec.left,
        top: spec.top,
        width: 4,
        height: 8,
        borderRadius: 2,
        backgroundColor: spec.color,
        opacity,
        transform: [{ scale }, { translateY: lift }],
        shadowColor: spec.color,
        shadowOpacity: 1,
        shadowRadius: 6,
      }}
    />
  );
}

function RingTwinkles({
  box,
  colors,
  count,
}: {
  box: number;
  colors: string[];
  count: number;
}) {
  const specs = useMemo(() => {
    const r = box * 0.47;
    const cx = box / 2;
    const cy = box / 2;
    return Array.from({ length: count }, (_, i) => {
      const deg = (360 / count) * i + 12;
      const rad = (deg * Math.PI) / 180;
      const size = Math.max(3, box * 0.022);
      return {
        left: cx + Math.cos(rad) * r - size / 2,
        top: cy + Math.sin(rad) * r - size / 2,
        size,
        color: colors[i % colors.length]!,
        delay: i * 280,
        duration: 900 + (i % 3) * 200,
      };
    });
  }, [box, colors, count]);

  return (
    <>
      {specs.map((spec, i) => (
        <Twinkle key={i} spec={spec} />
      ))}
    </>
  );
}

function Twinkle({
  spec,
}: {
  spec: {
    left: number;
    top: number;
    size: number;
    color: string;
    delay: number;
    duration: number;
  };
}) {
  const tw = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(tw, {
          toValue: 1,
          duration: spec.duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(tw, {
          toValue: 0,
          duration: spec.duration * 0.85,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.delay(300),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      tw.setValue(0);
    };
  }, [tw, spec.delay, spec.duration]);

  const scale = tw.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.4, 1.4, 0.5] });
  const opacity = tw.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 1, 0] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spec.left,
        top: spec.top,
        width: spec.size,
        height: spec.size,
        borderRadius: spec.size / 2,
        backgroundColor: spec.color,
        opacity,
        transform: [{ scale }],
        shadowColor: spec.color,
        shadowOpacity: 1,
        shadowRadius: spec.size * 2,
      }}
    />
  );
}

function AuroraSweep({ box }: { box: number }) {
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 4800,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      sweep.setValue(0);
    };
  }, [sweep]);

  const rotate = sweep.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const bandW = box * 0.22;
  const bandH = box * 0.08;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: box,
        height: box,
        transform: [{ rotate }],
        opacity: 0.55,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: box / 2 - bandW / 2,
          top: box * 0.12,
          width: bandW,
          height: bandH,
          borderRadius: bandH,
          backgroundColor: 'rgba(125,211,252,0.35)',
          shadowColor: '#7DD3FC',
          shadowOpacity: 0.9,
          shadowRadius: 12,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: box / 2 - bandW * 0.35,
          top: box * 0.18,
          width: bandW * 0.7,
          height: bandH * 0.65,
          borderRadius: bandH,
          backgroundColor: 'rgba(224,242,254,0.4)',
        }}
      />
    </Animated.View>
  );
}

function MoonbeamSway({
  box,
  offsetX,
  phaseMs = 0,
  heightScale = 1,
}: {
  box: number;
  offsetX: number;
  phaseMs?: number;
  heightScale?: number;
}) {
  const sway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(phaseMs),
        Animated.timing(sway, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(sway, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      sway.setValue(0);
    };
  }, [sway, phaseMs]);

  const rot = sway.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '18deg'] });
  const h = Math.max(12, box * 0.16 * heightScale);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: box / 2 + offsetX - 2,
        top: box * 0.04,
        width: 4,
        height: h,
        borderRadius: 2,
        backgroundColor: 'rgba(224,242,254,0.85)',
        transform: [{ rotate: rot }],
        shadowColor: '#7DD3FC',
        shadowOpacity: 0.95,
        shadowRadius: 10,
      }}
    />
  );
}

function FloatingGems({ box, colors }: { box: number; colors: string[] }) {
  const gems = useMemo(() => {
    const degs = [40, 130, 220, 310];
    const r = box * 0.46;
    const cx = box / 2;
    const cy = box / 2;
    return degs.map((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const s = Math.max(4, box * 0.03);
      return {
        left: cx + Math.cos(rad) * r - s / 2,
        top: cy + Math.sin(rad) * r - s / 2,
        size: s,
        color: colors[i % colors.length]!,
        delay: i * 420,
      };
    });
  }, [box, colors]);

  return (
    <>
      {gems.map((g, i) => (
        <BobbingGem key={i} spec={g} />
      ))}
    </>
  );
}

function BobbingGem({
  spec,
}: {
  spec: { left: number; top: number; size: number; color: string; delay: number };
}) {
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(bob, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      bob.setValue(0);
    };
  }, [bob, spec.delay]);

  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -spec.size * 1.1] });
  const rot = bob.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '55deg'] });
  const scale = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.85, 1.25, 0.9] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spec.left,
        top: spec.top,
        width: spec.size,
        height: spec.size,
        backgroundColor: spec.color,
        transform: [{ translateY: ty }, { rotate: rot }, { scale }],
        borderRadius: 2,
        opacity: 0.95,
        shadowColor: spec.color,
        shadowOpacity: 0.9,
        shadowRadius: spec.size,
      }}
    />
  );
}

function EmberPop({
  box,
  angleDeg,
  delayMs,
  color,
}: {
  box: number;
  angleDeg: number;
  delayMs: number;
  color: string;
}) {
  const pop = useRef(new Animated.Value(0)).current;
  const r = box * 0.43;
  const cx = box / 2;
  const cy = box / 2;
  const rad = (angleDeg * Math.PI) / 180;
  const size = Math.max(5, box * 0.034);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.timing(pop, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.back(1.8)),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(pop, {
          toValue: 0,
          duration: 420,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.delay(500),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pop.setValue(0);
    };
  }, [pop, delayMs]);

  const scale = pop.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0.15, 1.45, 0.35] });
  const opacity = pop.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 0] });
  const lift = pop.interpolate({ inputRange: [0, 1], outputRange: [0, -box * 0.1] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: cx + Math.cos(rad) * r - size / 2,
        top: cy + Math.sin(rad) * r - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity,
        transform: [{ scale }, { translateY: lift }],
        shadowColor: color,
        shadowOpacity: 1,
        shadowRadius: size * 2,
      }}
    />
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    overflow: 'visible',
  },
});
