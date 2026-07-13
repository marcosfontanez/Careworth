import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AppTheme } from '@/theme/appThemes';
import type { ThemePackDefinition } from '@/theme/themePacks';
import { getSoftCardStyle, getSoftCardTextStyles } from '@/theme/appThemeSemantics';
import { borderRadius, spacing } from '@/theme';

const UNLOCK_WHERE: Record<string, string> = {
  theme: 'Customize → App Theme & Layout',
  banner: 'Customize → My Pulse banner',
  border: 'Customize → Borders / My Borders',
};

const CHECKLIST_ITEM_IDS = ['theme', 'banner', 'border'] as const;

type Props = {
  pack: ThemePackDefinition;
  theme: AppTheme;
  /** When true, shows green checks (pack entitlement exists). */
  unlocked?: boolean;
};

/**
 * Where the three pack items live after unlock — theme, banner, and border equip separately.
 */
export function ThemePackUnlockChecklist({ pack, theme, unlocked = false }: Props) {
  const softCard = getSoftCardStyle(theme);
  const softText = getSoftCardTextStyles(theme);

  const unlockRows = useMemo(
    () =>
      CHECKLIST_ITEM_IDS.map((id) => {
        const item = pack.includedItems.find((entry) => entry.id === id);
        return {
          id,
          label: item?.label ?? id,
          where: UNLOCK_WHERE[id],
          icon: (item?.icon ?? 'ellipse-outline') as React.ComponentProps<typeof Ionicons>['name'],
        };
      }),
    [pack.includedItems],
  );

  return (
    <View style={[styles.card, softCard]}>
      <Text style={[styles.title, softText.title]}>
        {unlocked ? `${pack.name} unlocked` : 'One purchase unlocks four items'}
      </Text>
      <Text style={[styles.subtitle, softText.muted]}>
        {unlocked ? 'Each piece lives in its own Customize section. Equip them independently anytime.'
          : `${pack.shortLabel} theme, banner, legendary border, and ${pack.bonusSparks} bonus Sparks — housed in the sections below after purchase.`}
      </Text>
      {unlockRows.map((row) => (
        <View key={row.id} style={styles.row}>
          <View style={[styles.iconWrap, { borderColor: theme.border, backgroundColor: theme.chipBackground }]}>
            <Ionicons name={row.icon} size={14} color={theme.secondary} />
          </View>
          <View style={styles.copy}>
            <Text style={[styles.label, softText.body]}>{row.label}</Text>
            <Text style={[styles.where, softText.muted]}>{row.where}</Text>
          </View>
          {unlocked ? (
            <Ionicons name="checkmark-circle" size={18} color={theme.success} />
          ) : (
            <Ionicons name="lock-closed-outline" size={16} color={theme.textMuted} />
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: { fontSize: 14, fontWeight: '800' },
  subtitle: { fontSize: 12, lineHeight: 17, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0 },
  label: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  where: { fontSize: 11, lineHeight: 15, marginTop: 1 },
});
