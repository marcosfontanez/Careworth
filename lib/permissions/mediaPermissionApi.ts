import * as ImagePicker from 'expo-image-picker';
import { Camera, type PermissionResponse } from 'expo-camera';
import {
  mediaPermissionPhase,
  normalizeLiveBroadcastPermissions,
  type LiveBroadcastPermissionState,
  type MediaPermissionKind,
} from '@/lib/permissions/mediaPermissionTypes';

export async function getCameraPermission(): Promise<PermissionResponse> {
  return Camera.getCameraPermissionsAsync();
}

export async function getMicrophonePermission(): Promise<PermissionResponse> {
  return Camera.getMicrophonePermissionsAsync();
}

export async function getImagePickerCameraPermission(): Promise<PermissionResponse> {
  return ImagePicker.getCameraPermissionsAsync();
}

/** Native camera prompt — only call after in-app preprompt and when still requestable. */
export async function requestNativeCameraPermission(): Promise<PermissionResponse> {
  const current = await getCameraPermission();
  if (current.granted || mediaPermissionPhase(current) === 'blocked') return current;
  return Camera.requestCameraPermissionsAsync();
}

/** Image picker camera prompt — same OS permission, different Expo module entry point. */
export async function requestNativeImagePickerCameraPermission(): Promise<PermissionResponse> {
  const current = await getImagePickerCameraPermission();
  if (current.granted || mediaPermissionPhase(current) === 'blocked') return current;
  return ImagePicker.requestCameraPermissionsAsync();
}

/** Native microphone prompt — only call after in-app preprompt and when still requestable. */
export async function requestNativeMicrophonePermission(): Promise<PermissionResponse> {
  const current = await getMicrophonePermission();
  if (current.granted || mediaPermissionPhase(current) === 'blocked') return current;
  return Camera.requestMicrophonePermissionsAsync();
}

export async function checkLiveBroadcastPermissions(): Promise<LiveBroadcastPermissionState> {
  const [camera, microphone] = await Promise.all([
    getCameraPermission(),
    getMicrophonePermission(),
  ]);
  return normalizeLiveBroadcastPermissions(camera, microphone);
}

/**
 * Request any permissions that are still requestable.
 * Never prompts when blocked — caller should show the blocked modal instead.
 */
export async function requestLiveBroadcastPermissions(): Promise<LiveBroadcastPermissionState> {
  let camera = await getCameraPermission();
  let microphone = await getMicrophonePermission();

  if (!camera.granted && mediaPermissionPhase(camera) === 'requestable') {
    camera = await Camera.requestCameraPermissionsAsync();
  }
  if (!microphone.granted && mediaPermissionPhase(microphone) === 'requestable') {
    microphone = await Camera.requestMicrophonePermissionsAsync();
  }

  return normalizeLiveBroadcastPermissions(camera, microphone);
}

export function liveModalKind(missing: MediaPermissionKind[]) {
  const hasCamera = missing.includes('camera');
  const hasMic = missing.includes('microphone');
  if (hasCamera && hasMic) return 'camera_and_microphone' as const;
  if (hasMic) return 'microphone' as const;
  return 'camera' as const;
}
