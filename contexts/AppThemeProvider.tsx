import React, { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { restoreCustomizationFromCacheAfterLogin } from '@/lib/customization/restoreCustomizationFromCache';
import { useAppThemeStore } from '@/store/useAppThemeStore';

/**
 * Hydrates the PulseVerse **app theme** (My Pulse / Live / Circles palette).
 * Not related to {@link useThemeStore} device light/dark/system mode in lib/theme.ts.
 */
export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const hydrate = useAppThemeStore((s) => s.hydrate);
  const bindUserSession = useAppThemeStore((s) => s.bindUserSession);
  const syncFromProfile = useAppThemeStore((s) => s.syncFromProfile);
  const reconcileCurrentTheme = useAppThemeStore((s) => s.reconcileCurrentTheme);
  const hydrated = useAppThemeStore((s) => s.hydrated);
  const sessionUserId = useAppThemeStore((s) => s.sessionUserId);
  const profilePremiumThemeKey = useAppThemeStore((s) => s.profilePremiumThemeKey);
  const currentThemeKey = useAppThemeStore((s) => s.currentTheme.key);
  const { profile, user, applyProfilePatch } = useAuth();
  const restoreInFlightRef = useRef(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    void bindUserSession(user?.id ?? null);
  }, [hydrated, user?.id, bindUserSession]);

  useEffect(() => {
    if (!hydrated || !user?.id || sessionUserId !== user.id) return;
    syncFromProfile(profile?.appThemeKey, profile?.profileThemeKey, {
      userId: user.id,
    });
    reconcileCurrentTheme();
  }, [
    hydrated,
    sessionUserId,
    profile?.appThemeKey,
    profile?.profileThemeKey,
    user?.id,
    syncFromProfile,
    reconcileCurrentTheme,
  ]);

  useEffect(() => {
    if (!hydrated || !user?.id || !profile || sessionUserId !== user.id) return;
    if (restoreInFlightRef.current) return;
    restoreInFlightRef.current = true;
    void restoreCustomizationFromCacheAfterLogin(user.id, profile, applyProfilePatch).finally(() => {
      restoreInFlightRef.current = false;
    });
  }, [
    hydrated,
    user?.id,
    profile,
    profile?.appThemeKey,
    profile?.profileThemeKey,
    profile?.selectedBannerKey,
    sessionUserId,
    applyProfilePatch,
  ]);

  useEffect(() => {
    if (!hydrated || !profilePremiumThemeKey) return;
    if (currentThemeKey === profilePremiumThemeKey) return;
    reconcileCurrentTheme();
  }, [hydrated, profilePremiumThemeKey, currentThemeKey, reconcileCurrentTheme]);

  return <>{children}</>;
}
