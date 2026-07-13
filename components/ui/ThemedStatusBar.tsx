import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '@/hooks/useAppTheme';

/** Status bar content color follows the active PulseVerse app theme. */
export function ThemedStatusBar() {
  const { currentTheme: theme } = useAppTheme();
  return <StatusBar style={theme.semantics.statusBarStyle} />;
}
