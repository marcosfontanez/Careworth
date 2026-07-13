import type { PulseAvatarFrame } from '@/types';
import type { ThemePackBorderKey } from '@/theme/themePacks';
import {
  getPremiumPackBorderCatalogEntry,
  PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG,
  PULSE_RETRO_80S_NEON_FRAME_SLUG,
  PREMIUM_PACK_BORDER_CATALOG,
  type PremiumPackBorderCatalogEntry,
} from '@/lib/customization/packAssetCatalog';
import { staffPreviewAffectsBorder } from '@/lib/customization/staffPreviewTypes';
import type { StaffPreviewState } from '@/lib/customization/staffPreviewTypes';

export type PremiumPackBorderKey = ThemePackBorderKey;

export type PremiumPackBorderDefinition = PremiumPackBorderCatalogEntry & {
  frame: PulseAvatarFrame;
};

function buildFrameFromCatalog(entry: PremiumPackBorderCatalogEntry): PulseAvatarFrame {
  const isHorror = entry.key === 'healthcare_horror_stories_border';
  return {
    id: `preview-${entry.key}`,
    slug: entry.frameSlug,
    label: entry.name,
    subtitle: isHorror ? 'Emergency monitor pulse ring' : 'Synthwave electric trim',
    ringCaption: isHorror ? 'ICU' : '80s',
    prizeTier: 'exclusive',
    rarityTier: 'legendary',
    acquisitionTag: isHorror ? 'Health Care Horror Stories Theme Pack' : 'Retro 80s Theme Pack',
    monthStart: isHorror ? '2026-06-01' : '2026-06-01',
    ringColor: isHorror ? '#42B892' : '#00E7FF',
    glowColor: isHorror ? '#D81E3A' : '#FF2D9A',
  };
}

export const PREMIUM_PACK_BORDERS: Record<PremiumPackBorderKey, PremiumPackBorderDefinition> = {
  retro_80s_border: {
    ...PREMIUM_PACK_BORDER_CATALOG.retro_80s_border,
    frame: buildFrameFromCatalog(PREMIUM_PACK_BORDER_CATALOG.retro_80s_border),
  },
  healthcare_horror_stories_border: {
    ...PREMIUM_PACK_BORDER_CATALOG.healthcare_horror_stories_border,
    frame: buildFrameFromCatalog(PREMIUM_PACK_BORDER_CATALOG.healthcare_horror_stories_border),
  },
};

export function getPremiumPackBorderDefinition(key: PremiumPackBorderKey): PremiumPackBorderDefinition {
  return PREMIUM_PACK_BORDERS[key];
}

export function getPremiumPackBorderFrame(key: PremiumPackBorderKey): PulseAvatarFrame {
  return PREMIUM_PACK_BORDERS[key].frame;
}

export { PULSE_RETRO_80S_NEON_FRAME_SLUG, PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG };

export type ResolveProfileBorderInput = {
  equippedFrame?: PulseAvatarFrame | null;
  staffPreview?: StaffPreviewState | null;
  isOwner: boolean;
};

/** Staff preview overlays equipped border on owner profile only — never overwrites inventory. */
export function resolveProfileAvatarFrame(input: ResolveProfileBorderInput): PulseAvatarFrame | null | undefined {
  if (input.isOwner && input.staffPreview && staffPreviewAffectsBorder(input.staffPreview)) {
    return getPremiumPackBorderFrame(input.staffPreview.borderKey!);
  }
  return input.equippedFrame;
}
