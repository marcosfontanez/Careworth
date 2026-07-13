import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { pulseColors, pulseRadius } from '@/lib/theme/pulseTheme';

type Size = 'sm' | 'md' | 'lg';

type Props = {
  size?: Size;
  /** When true, renders pulsing dot. Defaults true. */
  withDot?: boolean;
};

/**
 * Branded "LIVE" pill used across all live cards.
 * Single source of truth — change once, every card updates.
 */
export function LivePill({ size = 'md', withDot = true }: Props) {
  const isSmall = size === 'sm';
  const isLarge = size === 'lg';
  return (
    <View
      style={[
        styles.pill,
        isSmall ? styles.pillSm : isLarge ? styles.pillLg : styles.pillMd,
      ]}
    >
      {withDot ? <View style={[styles.dot, isSmall && styles.dotSm, isLarge && styles.dotLg]} /> : null}
      <Text style={[styles.text, isSmall && styles.textSm, isLarge && styles.textLg]}>LIVE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: pulseColors.live,
    borderRadius: pulseRadius.sm,
  },
  pillMd: {
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pillLg: {
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 6,
  },
  pillSm: {
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: pulseColors.text,
  },
  dotSm: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  dotLg: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontSize: 10,
    fontWeight: '900',
    color: pulseColors.text,
    letterSpacing: 0.6,
  },
  textSm: {
    fontSize: 9,
    letterSpacing: 0.5,
  },
  textLg: {
    fontSize: 12,
    letterSpacing: 0.9,
  },
});
