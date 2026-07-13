import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { AppThemeKey } from '@/theme/appThemes';
import { isHealthcareHorrorStoriesThemeKey, isRetro80sThemeKey } from '@/theme/appThemes';
import { Retro80sNeonGlow } from '@/components/theme/retro80s/Retro80sNeonGlow';
import { HealthcareHorrorStoriesNeonGlow } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesNeonGlow';

type Props = {
  themeKey: AppThemeKey;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  variant?: 'pill' | 'cta' | 'card';
  active?: boolean;
};

export function PremiumPackNeonGlow({ themeKey, children, ...rest }: Props) {
  if (isHealthcareHorrorStoriesThemeKey(themeKey)) {
    return <HealthcareHorrorStoriesNeonGlow {...rest}>{children}</HealthcareHorrorStoriesNeonGlow>;
  }
  if (isRetro80sThemeKey(themeKey)) {
    return <Retro80sNeonGlow {...rest}>{children}</Retro80sNeonGlow>;
  }
  return <>{children}</>;
}
