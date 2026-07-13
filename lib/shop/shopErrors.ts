import { shopErrorHint } from '@/lib/shop/shopErrorHints';

export { shopErrorHint };

/**
 * Prefer the server message when store validation failed — the generic hint hid
 * the real Google/Apple error (e.g. missing service account, wrong product ID).
 */
export function shopPurchaseErrorMessage(
  code: string,
  serverMessage: string,
  isBorderGift = false,
): string {
  const msg = serverMessage?.trim() ?? '';
  const preferServer =
    code === 'STORE_REJECTED' ||
    code === 'STORE_NOT_CONFIGURED' ||
    code === 'INVALID_RECEIPT' ||
    code === 'PRODUCT_MISMATCH' ||
    code === 'MISSING_SKU' ||
    code === 'FULFILLMENT_FAILED';
  if (preferServer && msg.length > 0) return msg;
  const hint = shopErrorHint(code, isBorderGift);
  return hint || msg || 'Purchase could not be completed.';
}
