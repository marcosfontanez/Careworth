/** Web store copy — may reference both App Store and Google Play. */

export function storeDisplayName(): string {
  return 'the store';
}

export function storeTitleName(): string {
  return 'App Store / Google Play';
}

export function directPurchaseLabel(): string {
  return 'Direct purchase · App Store / Google Play';
}

export function pulseVerseMobileAppLabel(): string {
  return 'PulseVerse mobile app';
}

export function borderCheckoutAppLabel(): string {
  return 'the PulseVerse iOS/Android app';
}

export function sparkBillingStorePhrase(): string {
  return 'the App Store or Google Play';
}

export function restorePurchasesSettingsSubtitle(): string {
  return 'Re-sync border purchases from your app store.';
}

export function recoverSparksAccessibilityLabel(): string {
  return 'Recover Sparks';
}

export function recoverSparksBusyLabel(): string {
  return 'Recovering…';
}

export function recoverSparksIdleLabel(): string {
  return 'Recover Sparks (don’t buy again)';
}

export function nativeStorePurchasesOnlyMessage(): string {
  return 'Store purchases are only available in the PulseVerse iOS or Android app build.';
}

export function restorePurchasesUnavailableMessage(): string {
  return 'Restore purchases is only available in the PulseVerse mobile app.';
}

export function borderPaidWebToast(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `Paid borders are purchased in ${app} (${price} in the catalog — charged by your app store).`;
  }
  return `Paid borders are purchased in ${app}.`;
}

export function borderFeaturedPurchaseHint(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `Listed at ${price} in the catalog — purchase in ${app} with your app store account (final price is set by Apple/Google).`;
  }
  return `Border purchases run in ${app} with the native store.`;
}

export function borderDetailCheckoutCopy(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `This border is listed at ${price} in the shop catalog; checkout runs in ${app} with your app store account (final price is set by Apple/Google).`;
  }
  return `Border purchases complete in ${app} with your app store account.`;
}

export function sparkPackWebInfoBody(): string {
  return 'Spark packs are purchased through the PulseVerse iOS or Android app (App Store / Google Play). After you buy on mobile while signed in as the same account, your balance updates everywhere — and you’ll get the same reward celebration (toast → gift reveal) as on native.';
}

export function sparkPackNativeBillingBody(storeDisplayPrice: string | undefined, tag?: string): string {
  if (storeDisplayPrice) {
    return `You’ll be charged ${storeDisplayPrice} through the App Store or Google Play${tag ? ` · ${tag}` : ''}.`;
  }
  return `Spark packs are billed through the App Store or Google Play. You’ll see localized pricing on the next step${tag ? ` · ${tag}` : ''}.`;
}

export function staffStoreConsoleLabel(): string {
  return 'App Store Connect / Google Play Console';
}

export function staffBorderSkuMissingMessage(sku: string | undefined): string {
  return `The store did not return ${sku ?? 'SKU'}. Check App Store Connect or Play Console.`;
}

export function staffSparkPackSkuMissingMessage(storeSku: string | undefined): string {
  if (storeSku) {
    return `The store has not returned ${storeSku} yet (propagating or missing in the console).`;
  }
  return 'This pack has no store product ID in the catalog.';
}
