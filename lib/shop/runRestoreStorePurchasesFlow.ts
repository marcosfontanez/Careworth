import { Platform } from 'react-native';
import { queryClient } from '@/lib/queryClient';
import { restorePurchasesUnavailableMessage } from '@/lib/platformStoreCopy';
import { shopKeys } from '@/lib/shop/queryKeys';
import type { RestoreFlowResult } from '@/lib/shop/restoreStorePurchasesMessages';
import { purchaseService } from '@/services/shop/purchaseService';

export type { RestoreFlowResult } from '@/lib/shop/restoreStorePurchasesMessages';

export const RESTORE_PURCHASES_TIMEOUT_MS = 120_000;

/**
 * Shared restore flow: native store restore → server fulfillment → shop refresh.
 * Used by Settings and Pulse Shop (App Review 3.1.1).
 */
export async function runRestoreStorePurchasesFlow(
  refreshAfterPurchase: () => Promise<void>,
): Promise<RestoreFlowResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'unavailable',
      message: restorePurchasesUnavailableMessage(),
    };
  }

  const outcome = await Promise.race([
    purchaseService.restoreStorePurchases(),
    new Promise<{ ok: false; code: string; message: string }>((resolve) =>
      setTimeout(
        () =>
          resolve({
            ok: false,
            code: 'RESTORE_TIMEOUT',
            message: 'Restore timed out. Try again when the App Store dialog is dismissed.',
          }),
        RESTORE_PURCHASES_TIMEOUT_MS,
      ),
    ),
  ]);

  if (!outcome.ok) {
    return { status: 'error', code: outcome.code, message: outcome.message };
  }

  await refreshAfterPurchase();
  await queryClient.invalidateQueries({ queryKey: shopKeys.catalog() });

  return { status: 'success', data: outcome.data };
}
