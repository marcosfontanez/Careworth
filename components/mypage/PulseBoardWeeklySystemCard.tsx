import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ProfileBoardShoutout } from '@/types';
import { weeklyPulseBoardTimeLabel } from '@/lib/pulseBoardSystemEntry';
import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';
import { getPillStyle, getPillTextStyle, getSoftCardStyle } from '@/theme/appThemeSemantics';
import { isLightAppThemeKey } from '@/theme/appThemes';
import { borderRadius, colors, pulseverse, shadows, spacing, typography } from '@/theme';

type Props = {
  item: ProfileBoardShoutout;
  /** Profile owner — shows overflow menu for hide / opt-out. */
  isOwner?: boolean;
  onOwnerMenu?: (item: ProfileBoardShoutout) => void;
  compact?: boolean;
};

/**
 * Official PulseVerse weekly shoutout — visually distinct from visitor bubbles.
 */
export const PulseBoardWeeklySystemCard = memo(function PulseBoardWeeklySystemCard({
  item,
  isOwner = false,
  onOwnerMenu,
  compact = false,
}: Props) {
  const theme = useMyPulseSurfaceTheme();
  const light = isLightAppThemeKey(theme.key);
  const softCard = useMemo(() => getSoftCardStyle(theme), [theme]);
  const officialPill = useMemo(() => getPillStyle(theme, 'selected'), [theme]);
  const officialPillText = useMemo(() => getPillTextStyle(theme, 'selected'), [theme]);

  const body = (item.body ?? '').trim() || 'Thanks for being part of PulseVerse this week.';
  const timeLabel = weeklyPulseBoardTimeLabel(item);

  return (
    <View
      style={[
        styles.wrap,
        compact ? styles.wrapCompact : null,
        light
          ? [
              softCard,
              {
                backgroundColor: theme.cardAlt,
                borderColor: `${theme.primary}55`,
              },
            ]
          : null,
      ]}
    >
      {!light ? (
        <>
          <LinearGradient
            colors={[
              'rgba(34,211,238,0.14)',
              'rgba(15,23,42,0.92)',
              'rgba(8,14,28,0.88)',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.topShine} pointerEvents="none" />
        </>
      ) : (
        <View
          style={[styles.topShine, { backgroundColor: `${theme.primary}12` }]}
          pointerEvents="none"
        />
      )}

      <View style={styles.headerRow}>
        <View style={styles.brandMark}>
          <LinearGradient
            colors={[pulseverse.electricSoft, pulseverse.electric]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.brandMarkInner}
          >
            <Ionicons name="pulse" size={14} color="#021627" />
          </LinearGradient>
        </View>

        <View style={styles.headerCopy}>
          <View style={styles.labelRow}>
            <Text style={[styles.kicker, light && { color: theme.primary }]}>Weekly Pulse</Text>
            <View style={[styles.officialPill, light ? officialPill : null]}>
              <Text style={[styles.officialPillText, light ? officialPillText : null]}>
                Official
              </Text>
            </View>
          </View>
          <Text style={[styles.authorLine, light && { color: theme.text }]}>PulseVerse</Text>
        </View>

        <Text style={[styles.timeMeta, light && { color: theme.textMuted }]}>{timeLabel}</Text>

        {isOwner && onOwnerMenu ? (
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => onOwnerMenu(item)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Weekly Pulse options"
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={18}
              color={light ? theme.textMuted : colors.dark.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <Text
        style={[
          styles.body,
          compact ? styles.bodyCompact : null,
          light && { color: theme.textMuted },
        ]}
        numberOfLines={compact ? 3 : 6}
      >
        {body}
      </Text>

      <View style={styles.footerRow} pointerEvents="none">
        <Ionicons name="sparkles-outline" size={11} color={theme.primary} />
        <Text style={[styles.footerHint, light && { color: theme.textMuted }]}>
          From PulseVerse · one note each week
        </Text>
      </View>
    </View>
  );
});

/** Pressable wrapper when the whole card opens owner actions (non-owner: inert). */
export function PulseBoardWeeklySystemCardPressable({
  item,
  isOwner,
  onOwnerMenu,
  compact,
}: Props) {
  if (isOwner && onOwnerMenu) {
    return (
      <Pressable
        onPress={() => onOwnerMenu(item)}
        style={({ pressed }) => [pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Weekly Pulse from PulseVerse"
      >
        <PulseBoardWeeklySystemCard
          item={item}
          isOwner={isOwner}
          onOwnerMenu={onOwnerMenu}
          compact={compact}
        />
      </Pressable>
    );
  }

  return <PulseBoardWeeklySystemCard item={item} isOwner={false} compact={compact} />;
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.28)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    marginVertical: spacing.xs,
    ...shadows.subtle,
  },
  wrapCompact: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.92,
  },
  topShine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '36%',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    padding: 1,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.35)',
  },
  brandMarkInner: {
    flex: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.55,
    textTransform: 'uppercase',
    color: colors.primary.teal,
  },
  officialPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.chip,
    backgroundColor: 'rgba(20,184,166,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
  },
  officialPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.35,
    textTransform: 'uppercase',
    color: colors.primary.teal,
  },
  authorLine: {
    ...typography.subtitle,
    fontSize: 14,
    color: colors.dark.text,
    marginTop: 2,
  },
  timeMeta: {
    ...typography.caption,
    color: colors.dark.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  menuBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -2,
  },
  body: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.dark.textSecondary,
  },
  bodyCompact: {
    fontSize: 13,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.sm,
  },
  footerHint: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.dark.textMuted,
    letterSpacing: 0.15,
  },
});
