/** iOS stub — Android legacy SKU aliases are not used on iOS. */

export const LEGACY_ANDROID_SPARK_STORE_IDS: Record<string, readonly string[]> = {};

export const LEGACY_ANDROID_BORDER_STORE_IDS: Record<string, readonly string[]> = {};

export function legacyAndroidIdsForCatalogSku(_catalogAndroidId: string | null | undefined): string[] {
  return [];
}

export function allAndroidStoreIdsForItem(_catalogAndroidId: string | null | undefined): string[] {
  return [];
}

export function applyLegacyAndroidStoreAliases<T extends { slug: string; store_product_id_android?: string | null }>(
  _map: Map<string, T>,
  _rows: T[],
): void {}

export function androidStoreProductIdsEquivalent(
  _purchaseProductId: string,
  _catalogAndroidId: string | null | undefined,
): boolean {
  return false;
}
