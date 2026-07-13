import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { useThemePackEntitlements } from '@/hooks/useThemePackEntitlements';
import { getAppThemeByKey, type AppTheme, type FreeAppThemeKey, type PremiumAppThemeKey } from '@/theme/appThemes';
import { THEME_PACKS } from '@/theme/themePacks';
import { isThemePackOwned } from '@/lib/customization/themeEntitlements';
import { borderRadius, spacing } from '@/theme';

type Props = {
  surfaceColor?: string;
  borderColor?: string;
  textColor?: string;
  textMutedColor?: string;
};

function ThemePreviewSwatch({ theme }: { theme: AppTheme }) {
  return (
    <View style={[styles.previewFrame, { borderColor: theme.border, backgroundColor: theme.background }]}>
      <View style={[styles.previewHeader, { backgroundColor: theme.surface }]} />
      <View style={styles.previewBody}>
        <View style={[styles.previewCard, { backgroundColor: theme.card, borderColor: theme.border }]} />
        <View style={[styles.previewCard, styles.previewCardShort, { backgroundColor: theme.cardAlt, borderColor: theme.border }]} />
      </View>
    </View>
  );
}

function EquipThemeCard({
  theme,
  selected,
  saving,
  onSelect,
}: {
  theme: AppTheme;
  selected: boolean;
  saving: boolean;
  onSelect: () => void;
}) {
  const isFree = theme.isFree !== false;
  return (
    <Pressable
      onPress={onSelect}
      disabled={saving}
      style={[
        styles.card,
        {
          borderColor: selected ? theme.accent : theme.border,
          backgroundColor: theme.card,
        },
        selected && styles.cardSelected,
      ]}
    >
      <View style={styles.cardTop}>
        <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
          {theme.name}
        </Text>
        <View style={[styles.badge, { backgroundColor: theme.chipBackground, borderColor: theme.border }]}>
          <Text style={[styles.badgeText, { color: theme.textMuted }]}>
            {isFree ? 'Free' : 'Owned'}
          </Text>
        </View>
      </View>
      <ThemePreviewSwatch theme={theme} />
      {selected ? (
        <View style={[styles.checkWrap, { backgroundColor: theme.selectedBackground, borderColor: theme.accent }]}>
          {saving ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={16} color={theme.primary} />
              <Text style={[styles.selectedLabel, { color: theme.text }]}>Equipped</Text>
            </>
          )}
        </View>
      ) : null}
    </Pressable>
  );
}

/** Customize → equip owned themes only (no purchase copy). */
export function AppThemePickerSection({
  surfaceColor,
  borderColor,
  textColor,
  textMutedColor,
}: Props) {
  const router = useRouter();
  const {
    currentTheme,
    selectedThemeKey,
    profilePremiumThemeKey,
    setSelectedThemeKey,
    setPremiumThemeKey,
    freeThemes,
  } = useAppTheme();
  const { user, profile, applyProfilePatch } = useAuth();
  const { ownedPackKeys } = useThemePackEntitlements();
  const toast = useToast();
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const shellBg = surfaceColor ?? currentTheme.card;
  const shellBorder = borderColor ?? currentTheme.border;
  const titleColor = textColor ?? currentTheme.text;
  const mutedColor = textMutedColor ?? currentTheme.textMuted;

  const ownedPremiumThemes = THEME_PACKS.filter((pack) =>
    isThemePackOwned(pack.packKey, { ownedPackKeys }),
  ).map((pack) => getAppThemeByKey(pack.themeKey));

  const activeThemeName = currentTheme.name;

  const onSelectFree = useCallback(
    async (key: FreeAppThemeKey) => {
      if (key === selectedThemeKey && !profilePremiumThemeKey) return;
      if (savingKey) return;
      setSavingKey(key);
      const { remoteOk, pendingLocal } = await setSelectedThemeKey(key, { userId: user?.id ?? null });
      if (user?.id) {
        applyProfilePatch({ appThemeKey: key, profileThemeKey: key });
      }
      setSavingKey(null);
      if (remoteOk) toast.show('Theme saved.', 'success');
      else if (pendingLocal) toast.show('Theme saved on this device. Cloud sync pending.', 'info');
      else if (user?.id) toast.show('Could not save theme to cloud.', 'error');
    },
    [
      selectedThemeKey,
      profilePremiumThemeKey,
      savingKey,
      setSelectedThemeKey,
      user?.id,
      toast,
      applyProfilePatch,
    ],
  );

  const onSelectPremium = useCallback(
    async (key: PremiumAppThemeKey) => {
      if (profilePremiumThemeKey === key || savingKey) return;
      setSavingKey(key);
      const { remoteOk, pendingLocal } = await setPremiumThemeKey(key, {
        userId: user?.id ?? null,
        ownedPackKeys,
      });
      if (user?.id) {
        applyProfilePatch({ appThemeKey: key, profileThemeKey: key });
      }
      if (remoteOk) toast.show('Theme equipped.', 'success');
      else if (pendingLocal) toast.show('Theme equipped on this device. Cloud sync pending.', 'info');
      else {
        toast.show('Could not save theme.', 'error');
      }
      setSavingKey(null);
    },
    [profilePremiumThemeKey, savingKey, setPremiumThemeKey, user?.id, ownedPackKeys, toast, applyProfilePatch],
  );

  return (
    <View style={[styles.section, { backgroundColor: shellBg, borderColor: shellBorder }]}>
      <LinearGradient
        colors={[currentTheme.gradientStart, currentTheme.cardAlt]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.sectionHeaderWash}
        pointerEvents="none"
      />
      <View style={styles.sectionTitleRow}>
        <View style={styles.sectionTitleCopy}>
          <Text style={[styles.sectionKicker, { color: currentTheme.accent }]}>App Theme</Text>
          <Text style={[styles.sectionTitle, { color: titleColor }]}>Equip your look</Text>
        </View>
        <View style={[styles.currentPill, { backgroundColor: currentTheme.selectedBackground, borderColor: currentTheme.border }]}>
          <Text style={[styles.currentPillText, { color: currentTheme.text }]} numberOfLines={1}>
            {activeThemeName}
          </Text>
        </View>
      </View>
      <Text style={[styles.sectionHint, { color: mutedColor }]}>
        Themes style My Pulse, Live, and Circles. Banners and borders are chosen separately below.
      </Text>

      <Text style={[styles.groupLabel, { color: titleColor }]}>Free themes</Text>
      <View style={styles.grid}>
        {freeThemes.map((theme) => (
          <View key={theme.key} style={styles.gridCell}>
            <EquipThemeCard
              theme={theme}
              selected={selectedThemeKey === theme.key && !profilePremiumThemeKey}
              saving={savingKey === theme.key}
              onSelect={() => void onSelectFree(theme.key as FreeAppThemeKey)}
            />
          </View>
        ))}
      </View>

      {ownedPremiumThemes.length > 0 ? (
        <>
          <Text style={[styles.groupLabel, styles.groupLabelPremium, { color: titleColor }]}>
            Owned premium themes
          </Text>
          <View style={styles.grid}>
            {ownedPremiumThemes.map((theme) => (
              <View key={theme.key} style={styles.gridCell}>
                <EquipThemeCard
                  theme={theme}
                  selected={profilePremiumThemeKey === theme.key}
                  saving={savingKey === theme.key}
                  onSelect={() => void onSelectPremium(theme.key as PremiumAppThemeKey)}
                />
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Pressable
        style={[styles.shopLink, { borderColor: currentTheme.border }]}
        onPress={() => router.push({ pathname: '/pulse-shop', params: { tab: 'themes' } } as never)}
      >
        <Ionicons name="storefront-outline" size={16} color={currentTheme.secondary} />
        <Text style={[styles.shopLinkText, { color: titleColor }]}>Browse theme packs in Pulse Shop</Text>
        <Ionicons name="chevron-forward" size={16} color={mutedColor} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  sectionHeaderWash: { ...StyleSheet.absoluteFillObject, opacity: 0.35 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 6,
  },
  sectionTitleCopy: { flex: 1, minWidth: 0 },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  currentPill: {
    maxWidth: 118,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  currentPillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  sectionHint: { fontSize: 13, lineHeight: 18, marginBottom: spacing.md },
  groupLabel: { fontSize: 13, fontWeight: '800', marginBottom: spacing.sm },
  groupLabelPremium: { marginTop: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridCell: { width: '48%', flexGrow: 1, minWidth: 150 },
  card: {
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    minHeight: 120,
  },
  cardSelected: { shadowOpacity: 0.18, shadowRadius: 10, elevation: 4 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  cardTitle: { fontSize: 14, fontWeight: '800', flex: 1 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: { fontSize: 10, fontWeight: '800' },
  previewFrame: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: 6,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  previewHeader: { height: 8, borderRadius: 4, marginBottom: 5 },
  previewBody: { flexDirection: 'row', gap: 4, marginBottom: 5 },
  previewCard: { flex: 1, height: 22, borderRadius: 4, borderWidth: 1 },
  previewCardShort: { flex: 0.72 },
  checkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectedLabel: { fontSize: 11, fontWeight: '800' },
  shopLink: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
  },
  shopLinkText: { flex: 1, fontSize: 13, fontWeight: '700' },
});
