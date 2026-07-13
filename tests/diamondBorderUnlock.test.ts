import { describe, expect, it } from 'vitest';
import {
  canAffordDiamondUnlock,
  diamondUnlockPrice,
  isDiamondBorderUnlockEnabled,
  resolveDiamondUnlockAffordability,
} from '@/lib/shop/diamondBorderUnlock';
import type { ShopItemRow } from '@/lib/shop/types';

function border(partial: Partial<ShopItemRow>): ShopItemRow {
  return {
    id: '1',
    slug: 'test-border',
    type: 'border',
    category: 'borders',
    name: 'Test',
    description: '',
    rarity: 'rare',
    image_url: null,
    animation_url: null,
    spark_price: null,
    spark_amount: null,
    real_money_display_price: '$4.99',
    store_product_id_ios: 'ios',
    store_product_id_android: 'android',
    is_active: true,
    is_giftable: true,
    is_limited: false,
    inventory_count: null,
    release_at: null,
    expires_at: null,
    sort_order: 1,
    gift_contexts: null,
    metadata: {},
    created_at: '',
    updated_at: '',
    is_shop_item: true,
    is_earned_only: false,
    is_retired: false,
    diamond_unlock_enabled: false,
    diamond_price: null,
    ...partial,
  } as ShopItemRow;
}

describe('diamondBorderUnlock', () => {
  it('detects enabled borders with valid price', () => {
    const item = border({ diamond_unlock_enabled: true, diamond_price: 500 });
    expect(isDiamondBorderUnlockEnabled(item)).toBe(true);
    expect(diamondUnlockPrice(item)).toBe(500);
  });

  it('rejects gifts and packs', () => {
    expect(isDiamondBorderUnlockEnabled(border({ type: 'gift' } as any))).toBe(false);
    expect(isDiamondBorderUnlockEnabled(border({ type: 'spark_pack' } as any))).toBe(false);
  });

  it('computes affordability from available Diamonds only', () => {
    const item = border({ diamond_unlock_enabled: true, diamond_price: 500 });
    const ok = resolveDiamondUnlockAffordability(item, 600);
    expect(ok?.canAfford).toBe(true);
    expect(ok?.buttonLabel).toContain('500');

    const low = resolveDiamondUnlockAffordability(item, 225);
    expect(low?.canAfford).toBe(false);
    expect(low?.disabledHint).toContain('225');
    expect(canAffordDiamondUnlock(225, 500)).toBe(false);
  });
});
