import Constants from 'expo-constants';

type Extra = {
  storeIosUrl?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

/** App Store URL for version gate / update prompts on iOS. */
export function getStoreUrlForPlatform(): string {
  const e = extra();
  return e.storeIosUrl?.trim() || 'https://apps.apple.com/search?term=PulseVerse';
}
