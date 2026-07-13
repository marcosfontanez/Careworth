import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, layout, spacing, pulseverse } from '@/theme';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getPillStyle, getSectionTextStyles, getSoftCardStyle, usesSemanticThemeRecipes } from '@/theme/appThemeSemantics';
import { isLightAppThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';

type Props = {
  onGoLive: () => void;
  /** When false, hide the Go Live CTA (e.g. unsigned viewers). */
  showGoLive?: boolean;
};

/** Empty Happening Now — premium soft card with optional Go Live CTA. */
export function HappeningNowEmptyState({ onGoLive, showGoLive = true }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const sectionText = getSectionTextStyles(theme);
  const light = isLightAppThemeKey(theme.key);
  const recipeThemed = usesSemanticThemeRecipes(theme.key);
  const premiumPack = isPremiumPackThemeKey(theme.key);

  const card = (
    <View
      style={[
        styles.card,
        recipeThemed || light ? getSoftCardStyle(theme) : styles.cardDark,
      ]}
    >
      <View style={styles.iconRing}>
        <Ionicons name="radio-outline" size={28} color={theme.primary} />
      </View>
      <Text style={[styles.title, sectionText.title]}>No live streams right now</Text>
      <Text style={[styles.message, sectionText.subtitle]}>
        Start a stream or check back soon.
      </Text>
      {showGoLive ? (
        <Pressable
          onPress={onGoLive}
          style={({ pressed }) => [
            styles.cta,
            getPillStyle(theme, 'selected'),
            pressed && styles.ctaPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Go Live"
        >
          <Text style={[styles.ctaText, { color: theme.text }]}>Go Live</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.wrap}>
      {premiumPack ? (
        <AppThemedCardShell theme={theme} borderRadius={borderRadius.xl}>
          {card}
        </AppThemedCardShell>
      ) : (
        card
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: layout.screenPadding,
    marginTop: spacing.xs,
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing['2xl'],
    gap: spacing.md,
    borderRadius: 20,
  },
  cardDark: {
    backgroundColor: 'rgba(12,18,32,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.14)',
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(25, 211, 197, 0.1)',
    borderWidth: 1,
    borderColor: pulseverse.electricSoft + '55',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.25,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 20,
  },
  cta: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: 999,
  },
  ctaPressed: { opacity: 0.9 },
  ctaText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
