/** iOS — no Google Play references in restore settings toasts. */

export function restoreNoPurchasesFoundToast(): string {
  return 'No restorable purchases found on this Apple ID. If you were charged for Sparks, open Pulse Shop → your pack and try again, or use a Sandbox tester on TestFlight.';
}

export function restoreBordersUpToDateToast(): string {
  return 'Borders are up to date. Restore re-syncs paid borders; stuck Spark packs may need another purchase attempt after server recovery.';
}
