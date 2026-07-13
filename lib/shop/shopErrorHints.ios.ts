import { sharedShopErrorHint } from '@/lib/shop/shopErrorHints.shared';

/** iOS shop error hints — no Google Play / Android marketplace strings. */
export function shopErrorHint(code: string, isBorderGift = false): string {
  switch (code) {
    case 'IAP_UNAVAILABLE':
    case 'IAP_INIT_FAILED':
      return 'Purchases need the PulseVerse iOS app build with the App Store connected.';
    case 'STORE_NOT_CONFIGURED':
      return 'PulseVerse server is missing App Store verification keys. Your card may have been charged — reopen Pulse Shop after the team fixes Supabase secrets, or use Restore Purchases.';
    case 'MISSING_SKU':
      return 'This item has no App Store product ID in PulseVerse yet. Update shop_items in Supabase or redeploy migrations.';
    case 'ITEM_ALREADY_OWNED':
      return 'A prior purchase for this pack is still open. Don’t buy again — tap Recover Sparks below, then try Continue once more.';
    case 'SKU_NOT_FOUND':
    case 'sku-not-found':
      return 'This purchase isn’t available from the App Store yet. If you’re on the PulseVerse team, finish consumable IAP setup so product IDs match the shop catalog; everyone else can try again later or contact support.';
    default:
      return sharedShopErrorHint(code, isBorderGift);
  }
}
