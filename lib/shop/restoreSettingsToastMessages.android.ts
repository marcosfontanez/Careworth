/** Android — Google Play restore guidance. */

export function restoreNoPurchasesFoundToast(): string {
  return 'Google Play did not return any purchase on this device. If you were charged for Sparks, open Pulse Shop → your pack → Recover Sparks (do not buy again).';
}

export function restoreBordersUpToDateToast(): string {
  return 'Borders are up to date. Restore does not list stuck Spark packs when Play hides them — use Pulse Shop → Recover Sparks if you were charged.';
}
