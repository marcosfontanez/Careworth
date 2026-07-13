import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { colors, rhythm, spacing } from '@/theme';
import type { AppTheme } from '@/theme/appThemes';
import { getCircleCardFillStyle } from '@/lib/circles/circleThemedCard';
import { useAppTheme } from '@/hooks/useAppTheme';

/** Shared glass panel shell for Circle room identity cards (Start Here, prompt, rules, voices). */
export const circlePanelLayout = StyleSheet.create({
  panel: {
    marginHorizontal: rhythm.circleRoomHorizontalInset,
    marginBottom: rhythm.circlePanelMarginBottom,
    padding: rhythm.circlePanelPadding,
    borderRadius: rhythm.cardRadius,
    backgroundColor: 'rgba(12,18,32,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.22)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark.text,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.dark.textSecondary,
  },
});

export function themedCirclePanel(theme: AppTheme) {
  const fill = getCircleCardFillStyle(theme);
  return {
    panel: {
      ...circlePanelLayout.panel,
      backgroundColor: fill.backgroundColor,
      borderColor: fill.borderColor,
      borderWidth: fill.borderWidth ?? 1,
    },
    headerRow: circlePanelLayout.headerRow,
    title: { ...circlePanelLayout.title, color: theme.text },
    body: { ...circlePanelLayout.body, color: theme.textMuted },
  };
}

/** App-theme-aware panel tokens for Circle room cards. */
export function useCirclePanelTheme() {
  const { currentTheme } = useAppTheme();
  return useMemo(() => themedCirclePanel(currentTheme), [currentTheme]);
}
