/** iOS stub — Play SKU metadata lives in the Android module only (App Review 2.3.10). */

export type GooglePlayProductKind = 'consumable' | 'non_consumable';

export type GooglePlayLaunchProduct = {
  productId: string;
  kind: GooglePlayProductKind;
  catalogSlug: string;
  label: string;
};

export const GOOGLE_PLAY_LAUNCH_PRODUCTS: readonly GooglePlayLaunchProduct[] = [];

export const GOOGLE_PLAY_LAUNCH_PRODUCT_IDS: readonly string[] = [];

export const GOOGLE_PLAY_PREFETCH_PRODUCT_IDS: readonly string[] = [];

export function isGooglePlayConsumableProductId(_productId: string): boolean {
  return false;
}

export function buildGooglePlayConsoleChecklist(): string {
  return '';
}
