import type { OwnedBorderEntry } from '@/lib/borders/ownedTypes';
import { resolveShopBorderFrameSlug } from '@/lib/borders/frameSlug';

/**
 * Avatar border truth: `profiles.selected_pulse_avatar_frame_id` (+ slug embed).
 * Shop `user_inventory.is_equipped` can lag when equipping via the prize path.
 */
export function isShopBorderTileEquipped(
  entry: OwnedBorderEntry,
  equippedShopItemId: string | null,
  selectedPulseFrameSlug: string | null,
  selectedPulseFrameId: string | null = null,
): boolean {
  const mirroredSlug = resolveShopBorderFrameSlug(entry.item);
  if (selectedPulseFrameSlug) {
    return mirroredSlug !== null && mirroredSlug === selectedPulseFrameSlug;
  }
  // Prize-path equip can leave `user_inventory.is_equipped` true while profile
  // already points at a different pulse frame — never trust the shop flag alone.
  if (selectedPulseFrameId) {
    return false;
  }
  return equippedShopItemId === entry.item.id;
}

export function isPulseBorderTileEquipped(
  frameId: string,
  selectedPulseFrameId: string | null,
): boolean {
  return selectedPulseFrameId === frameId;
}
