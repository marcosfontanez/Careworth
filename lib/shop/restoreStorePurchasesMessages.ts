export type RestoreFlowResult =
  | { status: 'unavailable'; message: string }
  | { status: 'unauthorized'; message: string }
  | { status: 'error'; code: string; message: string }
  | { status: 'success'; data: Record<string, unknown> };

/** Pulse Shop — App Review copy (Guideline 3.1.1). */
export function shopRestoreFeedbackFromResult(
  result: RestoreFlowResult,
  platform: 'ios' | 'android' | 'web',
): {
  tone: 'error' | 'success' | 'empty';
  message: string;
} {
  if (result.status === 'error') {
    return {
      tone: 'error',
      message: "We couldn't restore purchases. Please try again.",
    };
  }
  if (result.status === 'unavailable' || result.status === 'unauthorized') {
    return { tone: 'error', message: result.message };
  }

  const found = Number(result.data.store_purchases_found ?? 0);
  if (platform === 'ios' && found === 0) {
    return {
      tone: 'empty',
      message: 'No previous restorable purchases were found for this Apple ID.',
    };
  }
  if (platform === 'android' && found === 0) {
    return {
      tone: 'empty',
      message: 'No previous restorable purchases were found on this device.',
    };
  }

  return { tone: 'success', message: 'Purchases restored successfully.' };
}
