import {
  checkLiveBroadcastPermissions,
  getCameraPermission,
  getImagePickerCameraPermission,
  getMicrophonePermission,
  liveModalKind,
  requestLiveBroadcastPermissions,
  requestNativeCameraPermission,
  requestNativeImagePickerCameraPermission,
  requestNativeMicrophonePermission,
} from '@/lib/permissions/mediaPermissionApi';
import { useMediaPermissionModal } from '@/lib/permissions/mediaPermissionModalStore';
import { openAppSettings } from '@/lib/permissions/openAppSettings';
import {
  mediaPermissionPhase,
  type LiveBroadcastPermissionState,
  type MediaPermissionModalKind,
} from '@/lib/permissions/mediaPermissionTypes';

async function maybeOpenSettings(action: 'continue' | 'not_now' | 'open_settings') {
  if (action === 'open_settings') {
    await openAppSettings();
  }
}

async function showModal(
  variant: 'preprompt' | 'denied' | 'blocked',
  kind: MediaPermissionModalKind,
) {
  return useMediaPermissionModal.getState().show(variant, kind);
}

/**
 * Privacy-safe camera flow for photo/video capture via ImagePicker.
 * Never opens Settings unless the user taps Open Settings.
 */
export async function ensureImagePickerCameraAccess(): Promise<boolean> {
  const current = await getImagePickerCameraPermission();
  if (current.granted) return true;

  const kind: MediaPermissionModalKind = 'camera';
  const phase = mediaPermissionPhase(current);

  if (phase === 'blocked') {
    await maybeOpenSettings(await showModal('blocked', kind));
    return false;
  }

  const preprompt = await showModal('preprompt', kind);
  if (preprompt !== 'continue') return false;

  const result = await requestNativeImagePickerCameraPermission();
  if (result.granted) return true;

  await maybeOpenSettings(await showModal('denied', kind));
  return false;
}

/**
 * Privacy-safe camera flow for expo-camera preview/recording.
 */
export async function ensureCameraAccess(): Promise<boolean> {
  const current = await getCameraPermission();
  if (current.granted) return true;

  const kind: MediaPermissionModalKind = 'camera';
  const phase = mediaPermissionPhase(current);

  if (phase === 'blocked') {
    await maybeOpenSettings(await showModal('blocked', kind));
    return false;
  }

  const preprompt = await showModal('preprompt', kind);
  if (preprompt !== 'continue') return false;

  const result = await requestNativeCameraPermission();
  if (result.granted) return true;

  await maybeOpenSettings(await showModal('denied', kind));
  return false;
}

/**
 * Privacy-safe microphone flow for expo-camera recording / live audio.
 */
export async function ensureMicrophoneAccess(): Promise<boolean> {
  const current = await getMicrophonePermission();
  if (current.granted) return true;

  const kind: MediaPermissionModalKind = 'microphone';
  const phase = mediaPermissionPhase(current);

  if (phase === 'blocked') {
    await maybeOpenSettings(await showModal('blocked', kind));
    return false;
  }

  const preprompt = await showModal('preprompt', kind);
  if (preprompt !== 'continue') return false;

  const result = await requestNativeMicrophonePermission();
  if (result.granted) return true;

  await maybeOpenSettings(await showModal('denied', kind));
  return false;
}

/** Camera + microphone for the in-app video recorder screen. */
export async function ensureVideoRecorderAccess(): Promise<{ camera: boolean; microphone: boolean }> {
  const camera = await ensureCameraAccess();
  if (!camera) return { camera: false, microphone: false };

  const microphone = await ensureMicrophoneAccess();
  return { camera: true, microphone };
}

/**
 * Privacy-safe live broadcast permission flow.
 * Shows one combined preprompt, then native prompts only after Continue.
 */
export async function ensureLiveBroadcastAccess(): Promise<LiveBroadcastPermissionState> {
  let state = await checkLiveBroadcastPermissions();
  if (state.allGranted) return state;

  const kind = liveModalKind(state.missing);

  if (state.blocked.length > 0 && state.requestable.length === 0) {
    await maybeOpenSettings(await showModal('blocked', kind));
    return checkLiveBroadcastPermissions();
  }

  const preprompt = await showModal('preprompt', kind);
  if (preprompt !== 'continue') return state;

  state = await requestLiveBroadcastPermissions();
  if (state.allGranted) return state;

  await maybeOpenSettings(await showModal('denied', kind));
  return state;
}

/** Read-only check for UI gating — never prompts or opens Settings. */
export { checkLiveBroadcastPermissions, requestLiveBroadcastPermissions };
