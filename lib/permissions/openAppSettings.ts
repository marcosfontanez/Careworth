import * as Linking from 'expo-linking';

/** Opens the PulseVerse page in system Settings (iOS / Android). User-initiated only. */
export async function openAppSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch (err) {
    if (__DEV__) console.warn('[openAppSettings]', err);
    return false;
  }
}
