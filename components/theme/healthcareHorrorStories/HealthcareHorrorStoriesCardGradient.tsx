import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getHealthcareHorrorCardGradientColors } from '@/theme/appThemeSemantics';
import type { AppTheme } from '@/theme/appThemes';

type Props = {
  width: number;
  height: number;
  borderRadius?: number;
  theme: AppTheme;
};

/** Diagonal dirty-green → crimson wash — matches Live hub promo cards. */
export function HealthcareHorrorStoriesCardGradient({
  width,
  height,
  borderRadius = 0,
  theme,
}: Props) {
  return (
    <LinearGradient
      colors={getHealthcareHorrorCardGradientColors(theme)}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, { width, height, borderRadius }]}
      pointerEvents="none"
    />
  );
}
