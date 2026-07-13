import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { restorePurchasesUnavailableMessage } from '@/lib/platformStoreCopy';
import { runRestoreStorePurchasesFlow, type RestoreFlowResult } from '@/lib/shop/runRestoreStorePurchasesFlow';
import { shopRestoreFeedbackFromResult } from '@/lib/shop/restoreStorePurchasesMessages';
import {
  restoreBordersUpToDateToast,
  restoreNoPurchasesFoundToast,
} from '@/lib/shop/restoreSettingsToastMessages';

export type RestoreInlineFeedback =
  | { kind: 'idle' }
  | { kind: 'loading'; message: 'Restoring…' }
  | { kind: 'success'; message: string }
  | { kind: 'empty'; message: string }
  | { kind: 'error'; message: string };

type ToastNotify = (message: string, type: 'success' | 'error' | 'info') => void;

function settingsToastFromResult(result: RestoreFlowResult, notify: ToastNotify): void {
  if (result.status === 'unavailable') {
    notify(result.message, 'info');
    return;
  }
  if (result.status === 'unauthorized') {
    notify(result.message, 'error');
    return;
  }
  if (result.status === 'error') {
    notify(
      result.code === 'RESTORE_FAILED'
        ? 'Could not restore purchases. Try again.'
        : result.message,
      'error',
    );
    return;
  }

  const d = result.data;
  const synced = Number(d.border_entitlements_synced ?? 0);
  const sparksRecovered = Number(d.sparks_recovered ?? 0);
  const found = Number(d.store_purchases_found ?? 0);
  const sparkSeen = Number(d.spark_purchases_seen ?? 0);

  if (sparksRecovered > 0) {
    notify(
      `Recovered ${sparksRecovered} Spark purchase${sparksRecovered === 1 ? '' : 's'} — your balance is updated.`,
      'success',
    );
  } else if (synced > 0) {
    notify(`Restored ${synced} border purchase${synced === 1 ? '' : 's'}.`, 'success');
  } else if (found === 0) {
    notify(restoreNoPurchasesFoundToast(), 'info');
  } else if (sparkSeen > 0) {
    notify(
      'Found a Spark purchase but could not credit it yet. Open Pulse Shop → your pack → Recover Sparks, and ensure the app is on the latest build.',
      'info',
    );
  } else {
    notify(restoreBordersUpToDateToast(), 'info');
  }
}

export function useRestoreStorePurchases(options: {
  userId: string | undefined;
  refreshAfterPurchase: () => Promise<void>;
  mode: 'shop-inline' | 'settings-toast';
  notify?: ToastNotify;
}) {
  const { userId, refreshAfterPurchase, mode, notify } = options;
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<RestoreInlineFeedback>({ kind: 'idle' });

  const restorePurchases = useCallback(async () => {
    if (busy) return;

    if (mode === 'shop-inline') {
      if (!userId) {
        setFeedback({
          kind: 'error',
          message: 'Sign in to restore purchases.',
        });
        return;
      }
      setBusy(true);
      setFeedback({ kind: 'loading', message: 'Restoring…' });
      try {
        const result = await runRestoreStorePurchasesFlow(refreshAfterPurchase);
        if (result.status === 'unavailable' || result.status === 'unauthorized') {
          setFeedback({ kind: 'error', message: result.message });
          return;
        }
        const mapped = shopRestoreFeedbackFromResult(
          result,
          Platform.OS as 'ios' | 'android' | 'web',
        );
        setFeedback({ kind: mapped.tone, message: mapped.message });
      } catch {
        setFeedback({
          kind: 'error',
          message: "We couldn't restore purchases. Please try again.",
        });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (Platform.OS === 'web') {
      notify?.(restorePurchasesUnavailableMessage(), 'info');
      return;
    }
    if (!userId) {
      notify?.('Sign in to restore purchases.', 'error');
      return;
    }

    setBusy(true);
    try {
      const result = await runRestoreStorePurchasesFlow(refreshAfterPurchase);
      if (notify) settingsToastFromResult(result, notify);
    } finally {
      setBusy(false);
    }
  }, [busy, mode, notify, refreshAfterPurchase, userId]);

  return {
    restorePurchases,
    restorePurchasesBusy: busy,
    restoreFeedback: feedback,
    clearRestoreFeedback: () => setFeedback({ kind: 'idle' }),
  };
}
