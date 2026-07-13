import type { ViewStyle } from 'react-native';
import type { AppTheme } from '@/theme/appThemes';
import { isHealthcareHorrorStoriesThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';

/** Inner card fill — transparent when AppThemedCardShell paints horror gradient / retro rim. */
export function getCircleCardFillStyle(
  theme: AppTheme,
): Pick<ViewStyle, 'backgroundColor' | 'borderColor' | 'borderWidth'> {
  if (isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return {
      backgroundColor: 'transparent',
      borderColor: theme.border,
      borderWidth: 1,
    };
  }
  return {
    backgroundColor: theme.card,
    borderColor: theme.border,
    borderWidth: 1,
  };
}

export function circleCardsUsePremiumShell(theme: AppTheme): boolean {
  return isPremiumPackThemeKey(theme.key);
}
