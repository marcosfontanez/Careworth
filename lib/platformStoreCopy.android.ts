/** Android-only store copy — Google Play marketplace strings. */

export function storeDisplayName(): string {
  return 'Google Play';
}

export function storeTitleName(): string {
  return 'Google Play';
}

export function directPurchaseLabel(): string {
  return 'Direct purchase · Google Play';
}

export function pulseVerseMobileAppLabel(): string {
  return 'PulseVerse Android app';
}

export function borderCheckoutAppLabel(): string {
  return 'the PulseVerse Android app';
}

export function sparkBillingStorePhrase(): string {
  return 'Google Play';
}

export function restorePurchasesSettingsSubtitle(): string {
  return 'Re-sync border purchases from Google Play.';
}

export function recoverSparksAccessibilityLabel(): string {
  return 'Recover Sparks from Google Play';
}

export function recoverSparksBusyLabel(): string {
  return 'Recovering from Google Play…';
}

export function recoverSparksIdleLabel(): string {
  return 'Recover Sparks (don’t buy again)';
}

export function nativeStorePurchasesOnlyMessage(): string {
  return 'Store purchases are only available in the PulseVerse Android app build.';
}

export function restorePurchasesUnavailableMessage(): string {
  return 'Restore purchases is only available in the PulseVerse Android app.';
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
    return `Listed at ${price} in the catalog — purchase in ${app} with your app store account (final price is set by Google).`;
  }
  return `Border purchases run in ${app} with the native store.`;
}

export function borderDetailCheckoutCopy(price: string | undefined): string {
  const app = borderCheckoutAppLabel();
  if (price) {
    return `This border is listed at ${price} in the shop catalog; checkout runs in ${app} with your app store account (final price is set by Google).`;
  }
  return `Border purchases complete in ${app} with your app store account.`;
}

export function sparkPackWebInfoBody(): string {
  return 'Spark packs are purchased through the PulseVerse Android app (Google Play). After you buy on mobile while signed in as the same account, your balance updates everywhere — and you’ll get the same reward celebration (toast → gift reveal) as on native.';
}

export function sparkPackNativeBillingBody(storeDisplayPrice: string | undefined, tag?: string): string {
  if (storeDisplayPrice) {
    return `You’ll be charged ${storeDisplayPrice} through Google Play${tag ? ` · ${tag}` : ''}.`;
  }
  return `Spark packs are billed through Google Play. You’ll see localized pricing on the next step${tag ? ` · ${tag}` : ''}.`;
}

export function staffStoreConsoleLabel(): string {
  return 'Google Play Console';
}

export function staffBorderSkuMissingMessage(sku: string | undefined): string {
  return `Play Billing did not return ${sku ?? 'SKU'}. Check Play Console.`;
}

export function staffSparkPackSkuMissingMessage(storeSku: string | undefined): string {
  if (storeSku) {
    return `Play Billing has not returned ${storeSku} yet (propagating or missing in Play Console).`;
  }
  return 'This pack has no Android product ID in the catalog.';
}
