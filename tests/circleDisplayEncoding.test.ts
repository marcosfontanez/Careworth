import { describe, expect, it } from 'vitest';
import {
  GENERAL_PUBLIC_CIRCLE_ICONS,
  looksLikeCircleMojibake,
  repairCircleDisplayText,
  resolveCircleIcon,
} from '@/lib/circles/circleDisplayEncoding';

describe('circleDisplayEncoding', () => {
  it('detects mojibake emoji fragments', () => {
    expect(looksLikeCircleMojibake('ðŸ¾')).toBe(true);
    expect(looksLikeCircleMojibake('🐾')).toBe(false);
  });

  it('repairs em dash and apostrophe mojibake', () => {
    expect(repairCircleDisplayText('Welcome â€” storytime')).toBe('Welcome — storytime');
    expect(repairCircleDisplayText('Show us your petâ€™s trait.')).toBe("Show us your pet's trait.");
  });

  it('resolves slug icons when stored icon is corrupted', () => {
    expect(resolveCircleIcon('petverse', 'ðŸ¾')).toBe(GENERAL_PUBLIC_CIRCLE_ICONS.petverse);
    expect(resolveCircleIcon('the-drama-room', 'ðŸµ')).toBe('🍵');
  });

  it('preserves valid legacy icons', () => {
    expect(resolveCircleIcon('nurses', '🩺')).toBe('🩺');
  });

  it('falls back to default icon for unknown corrupted slugs', () => {
    expect(resolveCircleIcon('brand-new-room', 'ðŸ')).toBe('✦');
  });
});
