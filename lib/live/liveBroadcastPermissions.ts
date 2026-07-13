/**
 * @deprecated Import from `@/lib/permissions/mediaPermissionTypes` or `@/lib/permissions/openAppSettings`.
 */
export {
  missingPermissionLabel,
  normalizeLiveBroadcastPermissions,
  type LiveBroadcastPermissionKind,
  type LiveBroadcastPermissionState,
} from '@/lib/permissions/mediaPermissionTypes';

export {
  checkLiveBroadcastPermissions,
  requestLiveBroadcastPermissions,
} from '@/lib/permissions/mediaPermissionApi';

export { openAppSettings } from '@/lib/permissions/openAppSettings';
