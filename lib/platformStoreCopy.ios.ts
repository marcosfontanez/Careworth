/** iOS-only store copy — no Google Play / Android marketplace strings (App Review 2.3.10). */

export function storeDisplayName(): string {
  return 'the App Store';
}

export function storeTitleName(): string {
  return 'App Store';
}

export function directPurchaseLabel(): string {
  return 'Direct purchase · App Store';
}

export function pulseVerseMobileAppLabel(): string {
  return 'PulseVerse iOS app';
}

export function borderCheckoutAppLabel(): string {
  return 'the PulseVerse iOS app';
}

export function sparkBillingStorePhrase(): string {
  return 'the App Store';
}

export function restorePurchasesSettingsSubtitle(): string {
  return 'Re-sync border purchases from the App Store (required for review).';
}

export function recoverSparksAccessibilityLabel(): string {
  return 'Recover Sparks from the App Store';
}

export function recoverSparksBusyLabel(): string {
  return 'Recovering from the App Store…';
}

export function recoverSparksIdleLabel(): string {
  return 'Recover Sparks (don’t buy again)';
}

export function nativeStorePurchasesOnlyMessage(): string {
  return 'Store purchases are only available in the PulseVerse iOS app build.';
}

export function restorePurchasesUnavailableMessage(): string {
  return 'Restore purchases is only available in the PulseVerse iOS app.';
}

export function borderPaidWebToast(price: string | undefined): string {
  const app = pulseVerseMobileAppLabel();
  if (price) {
    return `Paid borders are purchased in the ${app} (${price} in the catalog — charged by your app store).`;
  }
  return `Paid borders are purchased in the ${app}.`;
}

export function borderFeaturedPurchaseHint(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `Listed at ${price} in the catalog — purchase in ${app} with your app store account (final price is set by Apple).`;
  }
  return `Border purchases run in ${app} with the native store.`;
}

export function borderDetailCheckoutCopy(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `This border is listed at ${price} in the shop catalog; checkout runs in ${app} with your app store account (final price is set by Apple).`;
  }
  return `Border purchases complete in ${app} with your app store account.`;
}

export function sparkPackWebInfoBody(): string {
  return 'Spark packs are purchased through the PulseVerse iOS app (App Store). After you buy on mobile while signed in as the same account, your balance updates everywhere — and you’ll get the same reward celebration (toast → gift reveal) as on native.';
}

export function sparkPackNativeBillingBody(storeDisplayPrice: string | undefined, tag?: string): string {
  if (storeDisplayPrice) {
    return `You’ll be charged ${storeDisplayPrice} through the App Store${tag ? ` · ${tag}` : ''}.`;
  }
  return `Spark packs are billed through the App Store. You’ll see localized pricing on the next step${tag ? ` · ${tag}` : ''}.`;
}

export function staffStoreConsoleLabel(): string {
  return 'App Store Connect';
}

export function staffBorderSkuMissingMessage(sku: string | undefined): string {
  return `StoreKit did not return ${sku ?? 'SKU'}. Check App Store Connect or wait for propagation.`;
}

export function staffSparkPackSkuMissingMessage(storeSku: string | undefined): string {
  if (storeSku) {
    return `StoreKit has not returned ${storeSku} yet (propagating or missing in App Store Connect).`;
  }
  return 'This pack has no iOS product ID in the catalog.';
}
