import Constants from 'expo-constants';

type Extra = {
  storeAndroidUrl?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

/** Google Play listing URL for version gate / update prompts on Android. */
export function getStoreUrlForPlatform(): string {
  const e = extra();
  return (
    e.storeAndroidUrl?.trim() ||
    'https://play.google.com/store/apps/details?id=com.pulseverse.app'
  );
}
