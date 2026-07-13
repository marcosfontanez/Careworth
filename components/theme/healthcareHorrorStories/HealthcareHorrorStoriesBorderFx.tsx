import React from 'react';
import { StyleSheet, View } from 'react-native';
import { HealthcareHorrorStoriesBorderBloodDrip } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesBorderBloodDrip';
import { HealthcareHorrorStoriesEmergencyLights } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesEmergencyLights';
import { HealthcareHorrorStoriesRingPulseBorder } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesRingPulseBorder';
import { RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC } from '@/lib/customization/packAssetCatalog';
import { healthcareHorrorRingTraceRadius } from '@/lib/borders/healthcareHorrorRingTrace';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  box: number;
  photoDiameter?: number;
  active?: boolean;
  innerOpeningFrac?: number;
};

export function HealthcareHorrorStoriesBorderFx({
  box,
  photoDiameter,
  active = true,
  innerOpeningFrac = RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
}: Props) {
  const reduceMotion = useReduceMotion();

  if (!active || reduceMotion || box < 28) return null;

  const strokeW = Math.max(2, Math.min(3.5, box * 0.012));
  const traceR = healthcareHorrorRingTraceRadius(box, innerOpeningFrac, strokeW, photoDiameter);
  const ringSize = traceR * 2;
  const offset = (box - ringSize) / 2;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { width: box, height: box, borderRadius: box / 2 }]}
    >
      <HealthcareHorrorStoriesEmergencyLights size={box} />
      <HealthcareHorrorStoriesBorderBloodDrip size={box} />
      <View style={{ position: 'absolute', left: offset, top: offset }}>
        <HealthcareHorrorStoriesRingPulseBorder
          size={ringSize}
          strokeWidth={strokeW}
          radius={ringSize / 2}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 5,
    overflow: 'visible',
  },
});
