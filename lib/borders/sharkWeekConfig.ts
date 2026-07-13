/** Shark Week 2026 animated collectible border — slug + layout helpers. */

export const PULSE_SHARK_WEEK_FRAME_SLUG = 'shark-week-2026-border';
export const SHOP_SLUG_SHARK_WEEK_2026 = 'border-shark-week-2026';

/** Measured from processed `shark_week_base_frame.png` (scripts/process-shark-week-borders.mjs). */
export const SHARK_WEEK_INNER_OPENING_FRAC = 0.582;

/** Photo diameter as fraction of outer border box — snug inside the PNG hole. */
export const SHARK_WEEK_AVATAR_FRAC = 0.582;

/**
 * Lift photo toward the inner hole (hole center ≈ 6.8% above square center on base frame PNG).
 * Measured from `shark_week_base_frame.png` via scripts/process-shark-week-borders.mjs.
 */
export const SHARK_WEEK_AVATAR_OFFSET_Y_FRAC = -0.068;

/** Authored preview / motion reference box (px). */
export const SHARK_WEEK_REF_BOX = 320;

export type SharkWeekAvatarPlacement = {
  size: number;
  top: number;
  left: number;
  borderRadius: number;
};

/** Photo circle placement inside the outer border box. */
export function sharkWeekAvatarPlacement(outerBox: number): SharkWeekAvatarPlacement {
  const avatarSize = outerBox * SHARK_WEEK_AVATAR_FRAC;
  const centered = (outerBox - avatarSize) / 2;
  return {
    size: avatarSize,
    top: centered + outerBox * SHARK_WEEK_AVATAR_OFFSET_Y_FRAC,
    left: centered,
    borderRadius: avatarSize / 2,
  };
}

export function isSharkWeekFrameSlug(slug: string | null | undefined): boolean {
  return String(slug ?? '').trim().toLowerCase() === PULSE_SHARK_WEEK_FRAME_SLUG;
}

export function isSharkWeekShopSlug(slug: string | null | undefined): boolean {
  const s = String(slug ?? '').trim().toLowerCase();
  return s === SHOP_SLUG_SHARK_WEEK_2026 || s === 'border_shark_week_2026';
}

/** Outer square (px) that fits `photoDiameter` inside the frame opening. */
export function sharkWeekOuterBoxFromPhoto(photoDiameter: number): number {
  const fromOpening = photoDiameter / SHARK_WEEK_INNER_OPENING_FRAC;
  const fromAvatar = photoDiameter / SHARK_WEEK_AVATAR_FRAC;
  return Math.max(Math.ceil(fromOpening), Math.ceil(fromAvatar), photoDiameter + 12);
}

export function sharkWeekIntensityFromMotion(input: {
  previewMode?: boolean;
  visualMode: 'static' | 'lite' | 'full';
  photoDiameter: number;
}): 'low' | 'medium' | 'high' {
  if (input.previewMode || input.visualMode === 'full') {
    return input.photoDiameter >= 120 ? 'high' : input.photoDiameter >= 56 ? 'medium' : 'low';
  }
  return 'low';
}
