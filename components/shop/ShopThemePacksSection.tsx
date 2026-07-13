import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemePackEntitlements } from '@/hooks/useThemePackEntitlements';
import { THEME_PACKS, THEME_PACK_BONUS_SPARKS, type ThemePackDefinition } from '@/theme/themePacks';
import { isThemePackOwned } from '@/lib/customization/themeEntitlements';
import { ThemePackPreviewCard } from '@/components/mypage/themePacks/ThemePackPreviewCard';
import { PremiumThemePreviewModal } from '@/components/mypage/themePacks/PremiumThemePreviewModal';
import { colors, spacing } from '@/theme';

/**
 * Pulse Shop — discover and purchase premium theme packs.
 */
export function ShopThemePacksSection() {
  const { profile } = useAuth();
  const { ownedPackKeys } = useThemePackEntitlements();
  const roleAdmin = profile?.roleAdmin === true;
  const [previewPack, setPreviewPack] = useState<ThemePackDefinition | null>(null);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Theme Packs</Text>
      <Text style={styles.subtitle}>
        One purchase unlocks theme, My Pulse banner, legendary profile border, and {THEME_PACK_BONUS_SPARKS}{' '}
        bonus Sparks. Each piece appears in its own Customize section after unlock.
      </Text>
      <View style={styles.packList}>
        {THEME_PACKS.map((pack) => (
          <ThemePackPreviewCard
            key={pack.packKey}
            pack={pack}
            owned={isThemePackOwned(pack.packKey, { ownedPackKeys })}
            onPress={() => setPreviewPack(pack)}
          />
        ))}
      </View>
      {previewPack ? (
        <PremiumThemePreviewModal
          visible
          pack={previewPack}
          roleAdmin={roleAdmin}
          onClose={() => setPreviewPack(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  title: { fontSize: 20, fontWeight: '800', color: colors.dark.text, marginBottom: 6 },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.dark.textSecondary,
    marginBottom: spacing.md,
  },
  packList: {
    gap: spacing.lg,
  },
});
