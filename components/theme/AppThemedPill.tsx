import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Retro80sThemedPill } from '@/components/theme/retro80s/Retro80sThemedControl';
import { HealthcareHorrorStoriesThemedPill } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesThemedControl';
import { isHealthcareHorrorStoriesThemeKey, isRetro80sThemeKey, type AppTheme } from '@/theme/appThemes';
import { getPillStyle, getPillTextStyle, type PillState } from '@/theme/appThemeSemantics';

type Props = {
  theme: AppTheme;
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
};

/** Shared pill — Retro 80s gradient + neon shell when that theme is active. */
export function AppThemedPill({
  theme,
  label,
  selected = false,
  onPress,
  style,
  textStyle,
  disabled,
}: Props) {
  if (isRetro80sThemeKey(theme.key)) {
    return (
      <Retro80sThemedPill
        theme={theme}
        label={label}
        selected={selected}
        onPress={onPress}
        style={style}
        textStyle={textStyle}
        disabled={disabled}
      />
    );
  }

  if (isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return (
      <HealthcareHorrorStoriesThemedPill
        theme={theme}
        label={label}
        selected={selected}
        onPress={onPress}
        style={style}
        textStyle={textStyle}
        disabled={disabled}
      />
    );
  }

  const state: PillState = selected ? 'selected' : disabled ? 'disabled' : 'default';
  const pill = (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      style={({ pressed }) => [
        styles.pill,
        getPillStyle(theme, state),
        style,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[getPillTextStyle(theme, state), textStyle]}>{label}</Text>
    </Pressable>
  );

  return pill;
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.92 },
});
