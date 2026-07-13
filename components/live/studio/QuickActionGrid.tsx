import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  pulseColors,
  pulseRadius,
  pulseSpacing,
  pulseTypography,
} from '@/lib/theme/pulseTheme';
import {
  quickActionVariantStyles,
  type QuickActionVariant,
} from '@/lib/live/studio/liveStudioTheme';

export type QuickAction = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description?: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  loading?: boolean;
  variant?: QuickActionVariant;
  /** @deprecated use variant */
  tone?: 'default' | 'danger' | 'gold';
};

const TILE_HEIGHT = 92;
const SECTION_ORDER: { title: string; keys: string[] }[] = [
  {
    title: 'Broadcast',
    keys: ['mic', 'flip', 'brb', 'scene-live'],
  },
  {
    title: 'Scenes',
    keys: ['scene-starting', 'scene-ending', 'scene-qna', 'scene-poll'],
  },
  {
    title: 'Engagement',
    keys: ['create-poll', 'end-poll', 'qna', 'gifts', 'share'],
  },
  {
    title: 'Clips & studio',
    keys: ['clip-studio', 'mark-moment', 'clip-markers'],
  },
  {
    title: 'Safety & health',
    keys: ['health', 'mod', 'clear', 'edit'],
  },
  {
    title: 'Session',
    keys: ['end'],
  },
];

function resolveVariant(action: QuickAction): QuickActionVariant {
  if (action.variant) return action.variant;
  if (action.tone === 'danger') return 'danger';
  if (action.tone === 'gold') return 'gold';
  return 'default';
}

type TileProps = {
  action: QuickAction;
  columnWidth: number;
};

/** Uniform quick-action tile — fixed height, icon + label only. */
export function QuickActionTile({ action, columnWidth }: TileProps) {
  const variant = resolveVariant(action);
  const palette = quickActionVariantStyles[variant];
  const disabled = action.disabled || action.loading;

  return (
    <Pressable
      onPress={action.onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.outer,
        { width: columnWidth, height: TILE_HEIGHT },
        action.active && styles.outerActive,
        disabled && styles.outerDisabled,
        pressed && !disabled && styles.outerPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={action.description ? `${action.label}. ${action.description}` : action.label}
      accessibilityState={{ disabled, busy: action.loading }}
    >
      <LinearGradient colors={[...palette.gradient]} style={styles.card}>
        <View style={[styles.iconWell, { borderColor: palette.border }]}>
          {action.loading ? (
            <ActivityIndicator size="small" color={palette.iconColor} />
          ) : (
            <Ionicons name={action.icon} size={20} color={palette.iconColor} />
          )}
        </View>
        <Text style={styles.label} numberOfLines={2}>
          {action.label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

type GridProps = {
  actions: QuickAction[];
};

/** Grouped, scroll-friendly quick action grid — uniform tiles in two columns. */
export function QuickActionGrid({ actions }: GridProps) {
  const { width } = useWindowDimensions();
  const horizontalPad = pulseSpacing.lg * 2 + pulseSpacing.lg * 2;
  const gap = pulseSpacing.sm;
  const columnWidth = Math.floor((width - horizontalPad - gap) / 2);

  const actionMap = useMemo(() => {
    const map = new Map<string, QuickAction>();
    for (const action of actions) map.set(action.key, action);
    return map;
  }, [actions]);

  const sections = useMemo(() => {
    const placed = new Set<string>();
    const rows: { title: string; items: QuickAction[] }[] = [];

    for (const section of SECTION_ORDER) {
      const items = section.keys
        .map((key) => actionMap.get(key))
        .filter((a): a is QuickAction => Boolean(a));
      if (!items.length) continue;
      items.forEach((a) => placed.add(a.key));
      rows.push({ title: section.title, items });
    }

    const remainder = actions.filter((a) => !placed.has(a.key));
    if (remainder.length) {
      rows.push({ title: 'More', items: remainder });
    }

    return rows;
  }, [actions, actionMap]);

  return (
    <View style={styles.root}>
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={[styles.grid, { gap }]}>
            {section.items.map((action) => (
              <QuickActionTile key={action.key} action={action} columnWidth={columnWidth} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: pulseSpacing.lg,
    paddingBottom: pulseSpacing.md,
  },
  section: {
    gap: pulseSpacing.sm,
  },
  sectionTitle: {
    ...pulseTypography.caption,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: pulseColors.mutedText,
    paddingHorizontal: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  outer: {
    marginBottom: 0,
  },
  outerActive: {
    transform: [{ scale: 1.01 }],
  },
  outerDisabled: { opacity: 0.45 },
  outerPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  card: {
    flex: 1,
    borderRadius: pulseRadius.lg,
    paddingHorizontal: pulseSpacing.sm,
    paddingVertical: pulseSpacing.sm,
    borderWidth: 1,
    borderColor: pulseColors.border,
    backgroundColor: pulseColors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: pulseRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(7, 17, 31, 0.55)',
    borderWidth: 1,
  },
  label: {
    ...pulseTypography.caption,
    fontSize: 11,
    fontWeight: '800',
    color: pulseColors.text,
    lineHeight: 13,
    textAlign: 'center',
    minHeight: 26,
  },
});
