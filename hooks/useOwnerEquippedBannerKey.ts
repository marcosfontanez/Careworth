import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { ProfileBannerKey } from '@/lib/customization/profileBanners';
import {
  isThemePackProfileBannerKey,
  PROFILE_BANNER_THEME_GRADIENT_KEY,
} from '@/lib/customization/profileBanners';
import { readUserThemeCache } from '@/lib/customization/themeStorage';
import { useAppThemeStore } from '@/store/useAppThemeStore';

/**
 * Owner My Pulse banner key — prefers live auth profile, then device cache when
 * the profile row is stale after logout/login.
 */
export function useOwnerEquippedBannerKey(
  isOwner: boolean,
  fallbackBannerKey: ProfileBannerKey | null | undefined,
): ProfileBannerKey | null | undefined {
  const { profile, user } = useAuth();
  const sessionUserId = useAppThemeStore((s) => s.sessionUserId);
  const userSelectedLocally = useAppThemeStore((s) => s.userSelectedLocally);
  const [cachedBannerKey, setCachedBannerKey] = useState<ProfileBannerKey | null>(null);

  useEffect(() => {
    const userId = user?.id?.trim() ?? '';
    if (!isOwner || !userId || sessionUserId !== userId) {
      setCachedBannerKey(null);
      return;
    }
    let cancelled = false;
    void readUserThemeCache(userId).then((cache) => {
      if (!cancelled) setCachedBannerKey(cache.selectedBannerKey);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, user?.id, sessionUserId, profile?.selectedBannerKey]);

  if (!isOwner) return fallbackBannerKey;

  const profileKey = profile?.selectedBannerKey ?? null;

  if (
    userSelectedLocally &&
    cachedBannerKey &&
    cachedBannerKey !== profileKey &&
    isThemePackProfileBannerKey(cachedBannerKey)
  ) {
    const profileStale =
      profileKey == null ||
      profileKey === PROFILE_BANNER_THEME_GRADIENT_KEY ||
      (isThemePackProfileBannerKey(profileKey) && profileKey !== cachedBannerKey);
    if (profileStale) return cachedBannerKey;
  }

  return profileKey ?? cachedBannerKey ?? fallbackBannerKey ?? null;
}
