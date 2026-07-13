import type { ShopItemRow } from '@/lib/shop/types';
import { APP_STORE_SPARK_PACK_PRODUCTS } from '@/lib/shop/appStoreProducts';

/** Staff IAP checklist — iOS-only copy (no Play Console references). */
export function buildSparkPackStoreIdsForStaff(packs: ShopItemRow[]): string {
  const rows = [...packs]
    .filter((p) => p.type === 'spark_pack')
    .sort((a, b) => (a.spark_amount ?? 0) - (b.spark_amount ?? 0));

  const lines: string[] = [
    'Pulse Shop spark packs — create consumables with these exact product IDs:',
    '',
    'iOS checklist (lib/shop/appStoreProducts.ts):',
    ...APP_STORE_SPARK_PACK_PRODUCTS.map((p) => `  · ${p.productId} (${p.label})`),
    '',
    'Catalog rows (shop_items):',
    '',
  ];

  for (const p of rows) {
    const amt = p.spark_amount ?? 0;
    const ios = p.store_product_id_ios?.trim() || '(missing in catalog)';
    lines.push(`${amt.toLocaleString()} Sparks — ${p.name}`);
    lines.push(`  iOS: ${ios}`);
    lines.push('');
  }

  lines.push('iOS bundle ID: com.pulseverse.app');
  lines.push('Confirm Paid Apps Agreement is active in App Store Connect.');
  return lines.join('\n');
}
