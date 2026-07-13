import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Retro80sTravelingBorder } from '@/components/theme/retro80s/Retro80sTravelingBorder';
import { RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC } from '@/lib/customization/packAssetCatalog';
import { retro80sRingTraceRadius } from '@/lib/borders/retro80sRingTrace';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  box: number;
  /** Face diameter inside the ring — aligns the spark with the PNG neon band. */
  photoDiameter?: number;
  active?: boolean;
  innerOpeningFrac?: number;
};

/**
 * Traveling neon traced on the Retro 80s raster ring band — rendered above the PNG.
 */
export function Retro80sBorderFx({
  box,
  photoDiameter,
  active = true,
  innerOpeningFrac = RASTER_RETRO_80S_NEON_INNER_OPENING_FRAC,
}: Props) {
  const reduceMotion = useReduceMotion();

  if (!active || reduceMotion || box < 28) return null;

  const strokeW = Math.max(2, Math.min(3.5, box * 0.012));
  const traceR = retro80sRingTraceRadius(box, innerOpeningFrac, strokeW, photoDiameter);

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { width: box, height: box, borderRadius: box / 2 }]}
    >
      <Retro80sTravelingBorder
        width={box}
        height={box}
        borderRadius={box / 2}
        variant="circle"
        strokeWidth={strokeW}
        circleRadius={traceR}
        showFaintTrack={false}
        motionActive={!reduceMotion}
      />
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
