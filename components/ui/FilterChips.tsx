import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, Platform, View } from 'react-native';
import { colors, borderRadius, layout, spacing, typography } from '@/theme';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getPillStyle, getPillTextStyle, usesSemanticThemeRecipes } from '@/theme/appThemeSemantics';
import { AppThemedPill } from '@/components/theme/AppThemedPill';
import { isLightAppThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';

interface Props {
  options: string[];
  selected: string;
  onSelect: (val: string) => void;
  /** When true, chips use app theme pill recipes on light palettes. */
  themed?: boolean;
}

export function FilterChips({ options, selected, onSelect, themed = false }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const recipeThemed = themed && usesSemanticThemeRecipes(theme.key);
  const lightThemed = recipeThemed && isLightAppThemeKey(theme.key);
  const premiumPackThemed = recipeThemed && isPremiumPackThemeKey(theme.key);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((opt) => {
        const isActive = selected === opt;
        if (premiumPackThemed) {
          return (
            <AppThemedPill
              key={opt}
              theme={theme}
              label={opt}
              selected={isActive}
              onPress={() => {
                Haptics.selectionAsync();
                onSelect(opt);
              }}
            />
          );
        }
        const pillStyle = lightThemed ? getPillStyle(theme, isActive ? 'selected' : 'default') : null;
        const pillText = lightThemed ? getPillTextStyle(theme, isActive ? 'selected' : 'default') : null;
        return (
          <TouchableOpacity
            key={opt}
            style={[
              styles.chip,
              lightThemed ? pillStyle : null,
              !lightThemed && isActive && styles.active,
            ]}
            onPress={() => {
              Haptics.selectionAsync();
              onSelect(opt);
            }}
            activeOpacity={0.75}
          >
            {isActive && !lightThemed ? <View pointerEvents="none" style={styles.activeSheen} /> : null}
            <Text
              style={[
                styles.label,
                lightThemed ? pillText : null,
                !lightThemed && isActive && styles.activeLabel,
              ]}
            >
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 1,
    borderRadius: borderRadius['2xl'],
    backgroundColor: colors.dark.card,
    borderWidth: 1,
    borderColor: colors.dark.border,
    overflow: 'hidden',
  },
  active: {
    backgroundColor: colors.primary.teal,
    borderColor: 'rgba(255,255,255,0.18)',
    ...Platform.select({
      ios: {
        shadowColor: colors.primary.teal,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 3 },
      default: {},
    }),
  },
  activeSheen: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '50%',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  label: { ...typography.sectionLabel, color: colors.dark.textSecondary },
  activeLabel: { color: colors.dark.text, fontWeight: '700' },
});
