/**
 * Future equip flow when server entitlements validate pack ownership.
 * Theme, banner, and border are independent — never auto-equip all three.
 */

export type PackApplyChoice = 'use_pack' | 'keep_current';

export type PackApplyScope =
  | 'theme_only'
  | 'theme_and_banner'
  | 'theme_and_border'
  | 'full_pack'
  | 'banner_only'
  | 'border_only';

export type PackApplyPromptCopy = {
  title: string;
  message: string;
  usePackLabel: string;
  keepCurrentLabel: string;
};

/** Labels for future post-purchase / post-grant equip sheet (Customize or Shop). */
export const PACK_APPLY_SCOPE_LABELS: Record<PackApplyScope, string> = {
  theme_only: 'Apply Theme Only',
  theme_and_banner: 'Apply Theme + Banner',
  theme_and_border: 'Apply Theme + Border',
  full_pack: 'Apply Full Pack',
  banner_only: 'Equip Banner Only',
  border_only: 'Equip Border Only',
};

export function retro80sBannerReplacePrompt(hasCustomUpload: boolean): PackApplyPromptCopy | null {
  if (!hasCustomUpload) return null;
  return {
    title: 'Use Retro 80s Banner?',
    message: 'You already have a custom banner. Replace it with the included synthwave banner?',
    usePackLabel: 'Use Retro 80s Banner',
    keepCurrentLabel: 'Keep Current Banner',
  };
}

export function retro80sBorderReplacePrompt(hasEquippedBorder: boolean): PackApplyPromptCopy | null {
  if (!hasEquippedBorder) return null;
  return {
    title: 'Equip Retro 80s Border?',
    message: 'You already have a profile border equipped. Switch to the legendary neon frame?',
    usePackLabel: 'Equip Retro 80s Border',
    keepCurrentLabel: 'Keep Current Border',
  };
}

/** Future: map scope → which profile fields to update (theme keys, selected_banner_key, frame id). */
export function packApplyScopeTouchesTheme(scope: PackApplyScope): boolean {
  return scope === 'theme_only' || scope === 'theme_and_banner' || scope === 'theme_and_border' || scope === 'full_pack';
}

export function packApplyScopeTouchesBanner(scope: PackApplyScope): boolean {
  return scope === 'banner_only' || scope === 'theme_and_banner' || scope === 'full_pack';
}

export function packApplyScopeTouchesBorder(scope: PackApplyScope): boolean {
  return scope === 'border_only' || scope === 'theme_and_border' || scope === 'full_pack';
}
