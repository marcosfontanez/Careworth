import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getAppThemeByKey } from '@/theme/appThemes';
import { getSoftCardStyle } from '@/theme/appThemeSemantics';
import type { ThemePackDefinition } from '@/theme/themePacks';
import { THEME_PACK_BONUS_SPARKS } from '@/theme/themePacks';
import { PremiumPackNeonGlow } from '@/components/theme/PremiumPackNeonGlow';
import { PackBannerPreview } from './PackBannerPreview';
import { PackBorderPreview } from './PackBorderPreview';
import { borderRadius, spacing } from '@/theme';

type Props = {
  pack: ThemePackDefinition;
  owned?: boolean;
  onPress: () => void;
};

const INCLUDE_CHIPS = [
  { key: 'theme', label: 'App theme', icon: 'color-palette-outline' as const },
  { key: 'banner', label: 'Premium banner', icon: 'image-outline' as const },
  { key: 'border', label: 'Profile border', icon: 'ellipse-outline' as const },
  { key: 'sparks', label: `${THEME_PACK_BONUS_SPARKS} Sparks`, icon: 'flash-outline' as const },
];

export function ThemePackPreviewCard({ pack, owned = false, onPress }: Props) {
  const theme = getAppThemeByKey(pack.themeKey);
  const softCard = getSoftCardStyle(theme);
  const titleColor = theme.text;
  const bodyColor = theme.textMuted;
  const mutedColor = theme.textMuted;
  const cardWash = [
    `${theme.primary}2E`,
    `${theme.secondary}1F`,
    `${theme.accent}18`,
  ] as const;

  return (
    <PremiumPackNeonGlow themeKey={pack.themeKey} variant="card" active borderRadius={borderRadius.xl}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${pack.name} premium theme pack. ${owned ? 'Owned' : 'Available for purchase'}.`}
        style={({ pressed }) => [
          styles.card,
          softCard,
          { backgroundColor: theme.card, shadowColor: theme.primary, borderColor: theme.border },
          pressed && styles.cardPressed,
        ]}
      >
        <LinearGradient
          colors={cardWash}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGlow}
          pointerEvents="none"
        />
        <View style={styles.cardTop}>
          <View style={styles.titleCol}>
            <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
              {pack.name}
            </Text>
            <Text style={[styles.subtitle, { color: bodyColor }]} numberOfLines={3}>
              {pack.description}
            </Text>
          </View>
          {!owned ? (
            <View style={[styles.lockBadge, { borderColor: theme.secondary }]}>
              <Ionicons name="lock-closed" size={14} color={theme.secondary} />
            </View>
          ) : (
            <Ionicons name="checkmark-circle" size={20} color={theme.success} />
          )}
        </View>

        <View style={styles.includeRow}>
          {INCLUDE_CHIPS.map((chip) => (
            <View
              key={chip.key}
              style={[styles.includeChip, { borderColor: theme.border, backgroundColor: theme.chipBackground }]}
            >
              <Ionicons name={chip.icon} size={11} color={theme.secondary} />
              <Text style={[styles.includeChipText, { color: bodyColor }]}>{chip.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.heroBannerBlock}>
          <Text style={[styles.previewLabel, { color: mutedColor }]}>{pack.bannerName}</Text>
          <PackBannerPreview
            bannerKey={pack.bannerKey}
            height={112}
            borderRadius={borderRadius.lg}
            animate
            style={styles.heroBanner}
          />
          <Text style={[styles.heroCaption, { color: mutedColor }]} numberOfLines={2}>
            {pack.bannerDescription}
          </Text>
        </View>

        <View style={styles.pillRow}>
          <View style={[styles.premiumPill, { backgroundColor: theme.accent, borderColor: theme.primary }]}>
            <Text style={styles.premiumPillText}>4 items · theme pack</Text>
          </View>
          <Text style={[styles.price, { color: theme.secondary }]}>{pack.priceDisplay}</Text>
        </View>

        <View style={styles.previewRow}>
          <View style={styles.previewCol}>
            <Text style={[styles.previewLabel, { color: mutedColor }]}>App theme</Text>
            <View style={[styles.themeSwatchCard, softCard, { backgroundColor: theme.cardAlt }]}>
              <View style={[styles.miniPill, { backgroundColor: theme.primary }]} />
              <View style={[styles.miniLine, { backgroundColor: bodyColor, opacity: 0.5 }]} />
              <View style={[styles.miniLineShort, { backgroundColor: theme.accent, opacity: 0.55 }]} />
            </View>
          </View>
          <View style={styles.previewCol}>
            <Text style={[styles.previewLabel, { color: mutedColor }]}>{pack.borderName}</Text>
            <View style={styles.borderPreviewWrap}>
              <PackBorderPreview borderKey={pack.borderKey} photoDiameter={44} animate={false} />
            </View>
          </View>
        </View>
      </Pressable>
    </PremiumPackNeonGlow>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    overflow: 'hidden',
    position: 'relative',
    shadowOpacity: 0.32,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  cardPressed: { opacity: 0.92 },
  cardGlow: { ...StyleSheet.absoluteFillObject, opacity: 0.9 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  titleCol: { flex: 1, minWidth: 0 },
  title: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  subtitle: { fontSize: 11.5, lineHeight: 16, marginTop: 4 },
  includeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.sm,
  },
  includeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  includeChipText: { fontSize: 10, fontWeight: '700' },
  heroBannerBlock: { width: '100%', gap: 6, marginBottom: spacing.sm },
  heroBanner: { width: '100%' },
  heroCaption: { fontSize: 10, lineHeight: 14 },
  lockBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5,8,20,0.65)',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.sm,
  },
  premiumPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  premiumPillText: {
    color: '#F5F8FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  price: { fontSize: 11, fontWeight: '800', marginLeft: 'auto' },
  previewRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch' },
  previewCol: { flex: 1, minWidth: 0, gap: 4 },
  previewLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  themeSwatchCard: {
    borderRadius: borderRadius.md,
    padding: 8,
    justifyContent: 'center',
    gap: 4,
    minHeight: 56,
    borderWidth: 1,
  },
  borderPreviewWrap: { alignItems: 'center', justifyContent: 'center', minHeight: 56 },
  miniPill: { height: 8, borderRadius: 4, width: '70%' },
  miniLine: { height: 4, borderRadius: 2, width: '100%' },
  miniLineShort: { height: 4, borderRadius: 2, width: '55%' },
});
