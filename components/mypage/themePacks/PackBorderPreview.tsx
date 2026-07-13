import React from 'react';
import type { ThemePackBorderKey } from '@/theme/themePacks';
import { Retro80sBorderPreview } from './Retro80sBorderPreview';
import { HealthcareHorrorStoriesRasterBorderRing } from './HealthcareHorrorStoriesRasterBorderRing';

type Props = {
  borderKey: ThemePackBorderKey;
  photoDiameter?: number;
  avatarUrl?: string | null;
  animate?: boolean;
};

export function PackBorderPreview({
  borderKey,
  photoDiameter = 52,
  avatarUrl,
  animate = true,
}: Props) {
  if (borderKey === 'healthcare_horror_stories_border') {
    return (
      <HealthcareHorrorStoriesRasterBorderRing
        photoDiameter={photoDiameter}
        avatarUrl={avatarUrl}
        animate={animate}
      />
    );
  }
  return <Retro80sBorderPreview photoDiameter={photoDiameter} animate={animate} />;
}
