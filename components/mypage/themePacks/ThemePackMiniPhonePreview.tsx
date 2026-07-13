import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ProfileRenderThemeProvider } from '@/contexts/ProfileRenderThemeContext';
import { getAppThemeByKey } from '@/theme/appThemes';
import {
  getPillStyle,
  getPillTextStyle,
  getSoftCardStyle,
  getSoftCardTextStyles,
} from '@/theme/appThemeSemantics';
import type { ThemePackDefinition } from '@/theme/themePacks';
import { PremiumPackNeonGlow } from '@/components/theme/PremiumPackNeonGlow';
import { PackBannerPreview } from './PackBannerPreview';
import { PackBorderPreview } from './PackBorderPreview';
import { borderRadius, spacing } from '@/theme';

type Props = {
  pack: ThemePackDefinition;
  compact?: boolean;
};

/** Fake My Pulse mini preview — scoped provider only; never mutates global store. */
export function ThemePackMiniPhonePreview({ pack, compact = false }: Props) {
  const theme = getAppThemeByKey(pack.themeKey);
  const softCard = getSoftCardStyle(theme);
  const softText = getSoftCardTextStyles(theme);
  const user = pack.previewUser;

  return (
    <ProfileRenderThemeProvider theme={theme}>
      <PremiumPackNeonGlow
        themeKey={pack.themeKey}
        variant="card"
        active
        borderRadius={borderRadius.xl}
        style={styles.phoneGlow}
      >
        <View style={[styles.phone, compact && styles.phoneCompact, { borderColor: theme.border }]}>
          <LinearGradient
            colors={[...theme.pageGradient]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <PackBannerPreview bannerKey={pack.bannerKey} fill borderRadius={0} animate />
          <View style={styles.body}>
            <View style={styles.headerRow}>
              <PackBorderPreview
                borderKey={pack.borderKey}
                photoDiameter={compact ? 34 : 40}
                animate
              />
              <View style={styles.identity}>
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                  {user.displayName}
                </Text>
                <Text style={[styles.handle, { color: theme.textMuted }]} numberOfLines={1}>
                  {user.handle}
                </Text>
                <PremiumPackNeonGlow
                  themeKey={pack.themeKey}
                  variant="pill"
                  active
                  borderRadius={999}
                  style={styles.themeChipGlow}
                >
                  <View style={[styles.themeChip, getPillStyle(theme, 'selected')]}>
                    <Ionicons name="color-palette-outline" size={10} color={theme.secondary} />
                    <Text style={[styles.themeChipText, getPillTextStyle(theme, 'selected')]}>
                      Theme · {pack.name}
                    </Text>
                  </View>
                </PremiumPackNeonGlow>
              </View>
            </View>
            <Text style={[styles.bio, softText.muted]} numberOfLines={2}>
              {user.bio}
            </Text>
            <View style={styles.statsRow}>
              {(['Followers', 'Following', 'Pulse'] as const).map((label) => (
                <View key={label} style={[styles.statCard, softCard]}>
                  <Text style={[styles.statValue, softText.title]}>—</Text>
                  <Text style={[styles.statLabel, softText.muted]}>{label}</Text>
                </View>
              ))}
            </View>
            <View style={[styles.vibeCard, softCard]}>
              <View
                style={[
                  styles.iconChip,
                  {
                    borderColor: theme.semantics.iconChipBorder,
                    backgroundColor: theme.semantics.iconChipBackground,
                  },
                ]}
              >
                <Ionicons name="medkit-outline" size={12} color={theme.secondary} />
              </View>
              <View style={styles.vibeCopy}>
                <Text style={[styles.vibeTitle, softText.title]}>Current Vibe</Text>
                <Text style={[styles.vibeSub, softText.muted]}>Night shift on repeat</Text>
              </View>
            </View>
            <View style={styles.pillRow}>
              {user.tags.slice(0, compact ? 2 : 3).map((tag, index) => (
                <PremiumPackNeonGlow
                  key={tag}
                  themeKey={pack.themeKey}
                  variant="pill"
                  active={index === 0}
                  borderRadius={999}
                  style={styles.tagGlow}
                >
                  <View style={[styles.tagPill, getPillStyle(theme, index === 0 ? 'selected' : 'default')]}>
                    <Text
                      style={[styles.tagText, getPillTextStyle(theme, index === 0 ? 'selected' : 'default')]}
                    >
                      {tag}
                    </Text>
                  </View>
                </PremiumPackNeonGlow>
              ))}
            </View>
          </View>
        </View>
      </PremiumPackNeonGlow>
    </ProfileRenderThemeProvider>
  );
}

const styles = StyleSheet.create({
  phoneGlow: { width: '100%' },
  phone: {
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: '#050806',
  },
  phoneCompact: { maxHeight: 280 },
  body: { padding: spacing.sm + 2, gap: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 13, fontWeight: '800' },
  handle: { fontSize: 10, fontWeight: '700' },
  themeChipGlow: { alignSelf: 'flex-start', marginTop: 4 },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  themeChipText: { fontSize: 9, fontWeight: '800' },
  bio: { fontSize: 10, lineHeight: 14 },
  statsRow: { flexDirection: 'row', gap: 6 },
  statCard: {
    flex: 1,
    borderRadius: borderRadius.md,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
  },
  statValue: { fontSize: 11, fontWeight: '800' },
  statLabel: { fontSize: 8, fontWeight: '700', marginTop: 2 },
  vibeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
  },
  iconChip: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibeCopy: { flex: 1, minWidth: 0 },
  vibeTitle: { fontSize: 11, fontWeight: '800' },
  vibeSub: { fontSize: 9, marginTop: 2 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagGlow: { alignSelf: 'flex-start' },
  tagPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  tagText: { fontSize: 9, fontWeight: '700' },
});
