/** Shared shop error hints with no platform-specific store names. */
export function sharedShopErrorHint(code: string, isBorderGift = false): string {
  switch (code) {
    case 'DUPLICATE_PURCHASE':
      return isBorderGift
        ? 'This user already owns this border.'
        : 'You already own this border.';
    case 'SELF_GIFT_NOT_ALLOWED':
      return 'You can’t gift a border to yourself.';
    case 'GIFT_BLOCKED':
      return 'You can’t send a gift to this user.';
    case 'INVALID_RECIPIENT':
      return 'We couldn’t find that @handle.';
    case 'INVALID_GIFT_CONTEXT':
      return 'That gift target is no longer valid. Refresh and try again.';
    case 'INSUFFICIENT_SPARKS':
      return 'Not enough Sparks.';
    case 'INSUFFICIENT_DIAMONDS':
      return 'Not enough available Diamonds.';
    case 'DIAMOND_UNLOCK_NOT_ENABLED':
      return 'This border cannot be unlocked with Diamonds.';
    case 'DIAMOND_UNLOCK_FAILED':
      return 'Could not unlock with Diamonds. Try again.';
    case 'USER_CANCELLED':
      return 'Purchase was cancelled.';
    case 'INVALID_RECEIPT':
    case 'STORE_REJECTED':
      return 'The store could not validate this purchase. Try again or contact support.';
    case 'PRODUCT_MISMATCH':
      return 'Store product did not match the catalog item.';
    case 'FREE_CLAIM_NOT_AVAILABLE':
      return 'This border isn’t offered as a free claim anymore.';
    case 'FREE_CLAIM_FAILED':
      return 'Could not complete free claim. Try again.';
    case 'PURCHASE_IN_PROGRESS':
      return 'A purchase is already in progress. Wait for it to finish.';
    case 'PURCHASE_PENDING':
      return 'Purchase is pending approval. It will unlock once approved.';
    case 'IAP_TIMEOUT':
      return 'The store took too long. If you were charged, tap Restore in settings or contact support.';
    case 'PENDING_STORE_PURCHASE':
      return 'A previous purchase for this pack is still finishing. Tap Recover Sparks below, or close Pulse Shop and reopen it.';
    case 'NO_PENDING':
      return '';
    case 'FETCH_PRODUCTS_FAILED':
    case 'query-product':
      return 'Could not load products from the store. Check your connection, signing into Sandbox (iOS), and try again.';
    case 'empty-sku-list':
      return 'The store returned no products for this request. Confirm the product exists and your app’s bundle / package matches the console.';
    case 'FULFILLMENT_FAILED':
      return '';
    case 'RPC_NOT_FOUND':
      return '';
    default:
      return '';
  }
}
