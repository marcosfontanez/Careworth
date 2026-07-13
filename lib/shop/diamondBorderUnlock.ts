import type { ShopItemRow } from '@/lib/shop/types';
import { walletAmount } from '@/lib/shop/types';

/** True when the catalog row allows spending available Diamonds on this border. */
export function isDiamondBorderUnlockEnabled(item: ShopItemRow): boolean {
  if (item.type !== 'border') return false;
  return item.diamond_unlock_enabled === true;
}

/** Server-authoritative Diamond price; null when unlock is disabled or price unset. */
export function diamondUnlockPrice(item: ShopItemRow): number | null {
  if (!isDiamondBorderUnlockEnabled(item)) return null;
  const price = walletAmount(item.diamond_price);
  return price > 0 ? price : null;
}

export function canAffordDiamondUnlock(diamondsAvailable: number, price: number): boolean {
  return diamondsAvailable >= price && price > 0;
}

export type DiamondUnlockAffordability = {
  enabled: boolean;
  price: number;
  available: number;
  canAfford: boolean;
  buttonLabel: string;
  disabledHint: string | null;
};

export function resolveDiamondUnlockAffordability(
  item: ShopItemRow,
  diamondsAvailable: number,
): DiamondUnlockAffordability | null {
  const price = diamondUnlockPrice(item);
  if (price == null) return null;
  const available = Math.max(0, walletAmount(diamondsAvailable));
  const canAfford = canAffordDiamondUnlock(available, price);
  return {
    enabled: true,
    price,
    available,
    canAfford,
    buttonLabel: `Unlock with ${price.toLocaleString()} Diamonds`,
    disabledHint: canAfford
      ? null
      : `Need ${price.toLocaleString()} Diamonds · You have ${available.toLocaleString()}`,
  };
}
