import Constants from 'expo-constants';
import { Platform } from 'react-native';

type Extra = {
  storeIosUrl?: string;
  storeAndroidUrl?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

/** Store listing URL — web uses iOS link as default marketing fallback. */
export function getStoreUrlForPlatform(): string {
  const e = extra();
  if (Platform.OS === 'android') {
    return (
      e.storeAndroidUrl?.trim() ||
      'https://play.google.com/store/apps/details?id=com.pulseverse.app'
    );
  }
  return e.storeIosUrl?.trim() || 'https://apps.apple.com/search?term=PulseVerse';
}
