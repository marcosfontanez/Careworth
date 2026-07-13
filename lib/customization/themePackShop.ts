import type { ThemePackBorderKey, ThemePackKey } from '@/theme/themePacks';
import type { ShopItemRow } from '@/lib/shop/types';
import {
  PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG,
  PULSE_RETRO_80S_NEON_FRAME_SLUG,
} from '@/lib/customization/packAssetCatalog';

/** Supabase shop_items.slug for Retro 80s theme pack IAP bundle. */
export const RETRO_80S_THEME_PACK_SHOP_SLUG = 'theme-pack-retro-80s';

/** Supabase shop_items.slug for Health Care Horror Stories theme pack IAP bundle. */
export const HEALTHCARE_HORROR_STORIES_THEME_PACK_SHOP_SLUG = 'theme-pack-healthcare-horror-stories';

/** Pack-included legendary border rows (Browse borders + vault). */
export const RETRO_80S_BORDER_SHOP_SLUG = 'border-retro-80s-neon';
export const HEALTHCARE_HORROR_BORDER_SHOP_SLUG = 'border-healthcare-horror-stories';

const THEME_PACK_BORDER_SHOP_SLUGS = new Set([
  RETRO_80S_BORDER_SHOP_SLUG,
  HEALTHCARE_HORROR_BORDER_SHOP_SLUG,
  'border_retro_80s_neon',
  'border_healthcare_horror_stories',
]);

export function getThemePackShopSlug(packKey: ThemePackKey): string {
  if (packKey === 'theme_pack_retro_80s') return RETRO_80S_THEME_PACK_SHOP_SLUG;
  return HEALTHCARE_HORROR_STORIES_THEME_PACK_SHOP_SLUG;
}

/** Maps a theme-pack border shop row → catalog border key for {@link PackBorderPreview}. */
export function resolveThemePackBorderKeyFromShopItem(
  item: ShopItemRow | null | undefined,
): ThemePackBorderKey | null {
  if (!item || item.type !== 'border') return null;
  const slug = String(item.slug ?? '').trim().toLowerCase();
  const slugNorm = slug.replace(/-/g, '_');
  const meta = (item.metadata ?? {}) as {
    theme_pack_key?: unknown;
    pulse_frame_slug?: unknown;
  };
  const packKey =
    typeof meta.theme_pack_key === 'string' ? meta.theme_pack_key.trim() : '';
  if (packKey === 'theme_pack_retro_80s') return 'retro_80s_border';
  if (packKey === 'theme_pack_healthcare_horror_stories') return 'healthcare_horror_stories_border';

  const frameSlug =
    typeof meta.pulse_frame_slug === 'string' ? meta.pulse_frame_slug.trim().toLowerCase() : '';
  if (frameSlug === PULSE_RETRO_80S_NEON_FRAME_SLUG) return 'retro_80s_border';
  if (frameSlug === PULSE_HEALTHCARE_HORROR_STORIES_FRAME_SLUG) return 'healthcare_horror_stories_border';

  if (slug === RETRO_80S_BORDER_SHOP_SLUG || slugNorm === 'border_retro_80s_neon') {
    return 'retro_80s_border';
  }
  if (slug === HEALTHCARE_HORROR_BORDER_SHOP_SLUG || slugNorm === 'border_healthcare_horror_stories') {
    return 'healthcare_horror_stories_border';
  }
  return null;
}

export function isThemePackBorderShopItem(item: ShopItemRow | null | undefined): boolean {
  if (!item || item.type !== 'border') return false;
  if (resolveThemePackBorderKeyFromShopItem(item)) return true;
  const slug = String(item.slug ?? '').trim().toLowerCase();
  return THEME_PACK_BORDER_SHOP_SLUGS.has(slug);
}
