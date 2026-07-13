import { describe, expect, it } from 'vitest';
import { shopRestoreFeedbackFromResult } from '@/lib/shop/restoreStorePurchasesMessages';

describe('shopRestoreFeedbackFromResult', () => {
  it('maps errors to review copy', () => {
    expect(
      shopRestoreFeedbackFromResult({ status: 'error', code: 'RESTORE_FAILED', message: 'x' }, 'ios'),
    ).toEqual({
      tone: 'error',
      message: "We couldn't restore purchases. Please try again.",
    });
  });

  it('maps empty iOS restore to Apple ID copy', () => {
    expect(
      shopRestoreFeedbackFromResult(
        {
          status: 'success',
          data: { store_purchases_found: 0 },
        },
        'ios',
      ),
    ).toEqual({
      tone: 'empty',
      message: 'No previous restorable purchases were found for this Apple ID.',
    });
  });

  it('maps successful restore to success copy', () => {
    expect(
      shopRestoreFeedbackFromResult(
        {
          status: 'success',
          data: { store_purchases_found: 2, border_entitlements_synced: 1 },
        },
        'ios',
      ),
    ).toEqual({
      tone: 'success',
      message: 'Purchases restored successfully.',
    });
  });
});
