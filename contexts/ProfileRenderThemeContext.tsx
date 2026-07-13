import React, { createContext, useContext } from 'react';
import type { AppTheme } from '@/theme/appThemes';
import { useAppTheme } from '@/hooks/useAppTheme';

const ProfileRenderThemeContext = createContext<AppTheme | null>(null);

/**
 * Scoped override for My Pulse profile surfaces (public profile visits).
 * Never mutates the viewer's global app theme store.
 */
export function ProfileRenderThemeProvider({
  theme,
  children,
}: {
  theme: AppTheme;
  children: React.ReactNode;
}) {
  return (
    <ProfileRenderThemeContext.Provider value={theme}>{children}</ProfileRenderThemeContext.Provider>
  );
}

/**
 * My Pulse profile surface theme — uses {@link ProfileRenderThemeProvider} override
 * when visiting another user's profile; otherwise falls back to the viewer's app theme.
 */
export function useMyPulseSurfaceTheme(): AppTheme {
  const override = useContext(ProfileRenderThemeContext);
  const { currentTheme } = useAppTheme();
  return override ?? currentTheme;
}
