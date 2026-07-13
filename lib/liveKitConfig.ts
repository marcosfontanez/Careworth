import { shouldBootstrapLiveKitNative } from '@/lib/expoRuntime';

/** Shared LiveKit env check — used by video provider and feature flags. */
export function liveKitConfigured(): boolean {
  const url = process.env.EXPO_PUBLIC_LIVEKIT_URL?.trim();
  return Boolean(url && url.startsWith('wss://'));
}

/** True for release/store builds (not Metro dev). */
export function isProductionReleaseBuild(): boolean {
  return typeof __DEV__ !== 'undefined' && !__DEV__;
}

/** True when this binary can run the LiveKit native SDK (dev/EAS — not web/Expo Go). */
export function isLiveKitNativeAvailable(): boolean {
  return shouldBootstrapLiveKitNative();
}

/** True when client env advertises a WSS URL (optional — token mint also returns serverUrl). */
export function isLiveKitVideoReady(): boolean {
  return isLiveKitNativeAvailable() && liveKitConfigured();
}
