import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAppThemeByKey } from '@/theme/appThemes';
import {
  getPillStyle,
  getPillTextStyle,
  getSoftCardStyle,
  getSoftCardTextStyles,
  getThemedButtonStyle,
  getThemedButtonTextColor,
} from '@/theme/appThemeSemantics';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { useThemePackEntitlements } from '@/hooks/useThemePackEntitlements';
import type { ThemePackDefinition } from '@/theme/themePacks';
import { isThemePackOwned } from '@/lib/customization/themeEntitlements';
import { getThemePackShopSlug } from '@/lib/customization/themePackShop';
import { PremiumPackNeonGlow } from '@/components/theme/PremiumPackNeonGlow';
import { ThemePackMiniPhonePreview } from './ThemePackMiniPhonePreview';
import { PackBannerPreview } from './PackBannerPreview';
import { PackBorderPreview } from './PackBorderPreview';
import { ThemePackUnlockChecklist } from './ThemePackUnlockChecklist';
import { refreshThemePackUnlockCaches } from '@/lib/customization/themePackUnlockRefresh';
import { shopQueriesService } from '@/services/shop/shopQueries';
import { themePackEntitlementsService } from '@/services/supabase/themePackEntitlements';
import { purchaseService } from '@/services/shop/purchaseService';
import { borderRadius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  pack: ThemePackDefinition;
  roleAdmin?: boolean;
  onClose: () => void;
};

/**
 * Full premium pack preview — Shop discovery + equip hints. Customize uses equip-only cards.
 */
export function PremiumThemePreviewModal({
  visible,
  pack,
  roleAdmin = false,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user, refreshProfile, applyProfilePatch, profile } = useAuth();
  const { setPremiumThemeKey, profilePremiumThemeKey } = useAppTheme();
  const { ownedPackKeys, refetch: refetchEntitlements } = useThemePackEntitlements();
  const [purchasing, setPurchasing] = useState(false);
  const [granting, setGranting] = useState(false);
  const theme = getAppThemeByKey(pack.themeKey);
  const entitlementCtx = { ownedPackKeys };
  const owned = isThemePackOwned(pack.packKey, entitlementCtx);
  const isActiveOwned = profilePremiumThemeKey === pack.themeKey;
  const shopSlug = getThemePackShopSlug(pack.packKey);
  const softCard = getSoftCardStyle(theme);
  const softText = getSoftCardTextStyles(theme);
  const primaryBtn = getThemedButtonStyle(theme, 'primary');
  const sheetWash = [
    `${pack.swatches[0] ?? theme.primary}24`,
    `${pack.swatches[1] ?? theme.secondary}14`,
    `${pack.swatches[2] ?? theme.accent}10`,
  ] as const;

  const shopItemQuery = useQuery({
    queryKey: ['shop', 'themePackItem', shopSlug],
    queryFn: () => shopQueriesService.getShopItemBySlug(shopSlug),
    enabled: visible,
  });
  const shopItem = shopItemQuery.data;
  const canPurchase =
    Boolean(shopItem?.store_product_id_ios || shopItem?.store_product_id_android) &&
    shopItem?.is_active !== false;

  const refreshAfterUnlock = async () => {
    await Promise.all([
      refreshThemePackUnlockCaches(queryClient, user?.id),
      refetchEntitlements(),
      refreshProfile(),
    ]);
  };

  const handlePurchase = async () => {
    if (!shopItem || purchasing || !canPurchase) {
      if (!canPurchase) {
        toast.show('Theme pack is not configured for purchase on this platform yet.', 'info');
      }
      return;
    }
    setPurchasing(true);
    try {
      const result = await purchaseService.purchaseThemePack(shopItem);
      if (!result.ok) {
        toast.show(result.message || 'Purchase could not be completed.', 'error');
        return;
      }
      await refreshAfterUnlock();
      toast.show(
        `${pack.name} unlocked — theme, banner, border, and ${pack.bonusSparks} bonus Sparks are ready in Customize.`,
        'success',
      );
      onClose();
    } finally {
      setPurchasing(false);
    }
  };

  const handleApplyOwnedTheme = async () => {
    const { remoteOk, pendingLocal } = await setPremiumThemeKey(pack.themeKey, {
      userId: user?.id ?? null,
      ownedPackKeys,
      roleAdmin,
    });
    if (remoteOk) {
      applyProfilePatch({ appThemeKey: pack.themeKey, profileThemeKey: pack.themeKey });
      toast.show(`${pack.name} theme equipped. Banner and border unchanged.`, 'success');
      onClose();
    } else if (pendingLocal) {
      toast.show('Theme equipped on this device. Cloud sync pending.', 'info');
      onClose();
    } else {
      toast.show('Could not save theme to your profile.', 'error');
    }
  };

  const handleAdminGrant = async () => {
    if (!roleAdmin || owned || !user?.id || granting) return;
    setGranting(true);
    try {
      const result = await themePackEntitlementsService.adminGrantThemePack(user.id, pack.packKey);
      if (!result.ok) {
        toast.show(
          result.error?.includes('not_allowed')
            ? 'Admin grant requires migration 318 on Supabase.'
            : 'Could not grant theme pack. Check Supabase logs.',
          'error',
        );
        return;
      }
      await refreshAfterUnlock();
      toast.show(
        result.alreadyOwned
          ? `${pack.name} already owned — equip pieces in Customize My Pulse.`
          : `${pack.name} unlocked — theme, banner, border, and ${pack.bonusSparks} bonus Sparks are ready.`,
        'success',
      );
      onClose();
    } finally {
      setGranting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.semantics.overlayBackground }]}>
        <View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + spacing.md,
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <LinearGradient
            colors={sheetWash}
            style={styles.sheetWash}
            pointerEvents="none"
          />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleCol}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{pack.name} Theme Pack</Text>
              <Text style={[styles.sheetSubtitle, { color: theme.textMuted }]}>{pack.marketingSubtitle}</Text>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                  <Text style={styles.badgeText}>Premium Collectible</Text>
                </View>
                <View style={[styles.badge, { borderColor: theme.secondary, borderWidth: 1 }]}>
                  <Text style={[styles.badgeTextOutline, { color: theme.secondary }]}>Full Pack</Text>
                </View>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close preview">
              <Ionicons name="close" size={24} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <Text style={[styles.body, { color: theme.textMuted }]}>{pack.description}</Text>

            <ThemePackUnlockChecklist pack={pack} theme={theme} unlocked={owned} />

            <Text style={[styles.sectionLabel, { color: theme.secondary }]}>
              {pack.bannerName}
            </Text>
            <PackBannerPreview
              bannerKey={pack.bannerKey}
              height={176}
              borderRadius={borderRadius.lg}
              animate
            />
            <Text style={[styles.caption, softText.muted]}>{pack.bannerDescription}</Text>

            <Text style={[styles.sectionLabel, { color: theme.secondary }]}>Included App Theme</Text>
            <ThemePackMiniPhonePreview pack={pack} />

            <Text style={[styles.sectionLabel, { color: theme.secondary }]}>{pack.borderName}</Text>
            <View style={[styles.borderShowcase, softCard]}>
              <PackBorderPreview
                borderKey={pack.borderKey}
                photoDiameter={68}
                avatarUrl={profile?.avatarUrl}
                animate
              />
              <View style={styles.borderIdentity}>
                <Text style={[styles.borderNameLine, softText.title]}>{pack.previewUser.displayName}</Text>
                <Text style={[styles.borderHandleLine, softText.muted]}>{pack.previewUser.handle}</Text>
                <View style={[styles.legendPill, getPillStyle(theme, 'selected')]}>
                  <Text style={[styles.legendPillText, getPillTextStyle(theme, 'selected')]}>Legendary · Theme Pack</Text>
                </View>
              </View>
            </View>
            <Text style={[styles.caption, softText.muted]}>{pack.borderDescription}</Text>

            <Text style={[styles.sectionLabel, { color: theme.secondary }]}>Premium Styling Language</Text>
            <View style={[styles.chipRow, softCard]}>
              {pack.previewUser.tags.slice(0, 3).map((tag, index) => (
                <PremiumPackNeonGlow
                  key={tag}
                  themeKey={pack.themeKey}
                  variant="pill"
                  active={index === 0}
                  borderRadius={999}
                  style={styles.chipGlowWrap}
                >
                  <View style={[styles.chip, getPillStyle(theme, index === 0 ? 'selected' : 'default')]}>
                    <Text style={[styles.chipText, getPillTextStyle(theme, index === 0 ? 'selected' : 'default')]}>
                      {tag}
                    </Text>
                  </View>
                </PremiumPackNeonGlow>
              ))}
            </View>

            <Text style={[styles.sectionLabel, { color: theme.secondary }]}>Pack extras</Text>
            <View style={[styles.listCard, softCard]}>
              {pack.includedItems.map((item) => (
                <View key={item.id} style={styles.listRow}>
                  <View style={[styles.listIcon, { borderColor: theme.border, backgroundColor: theme.chipBackground }]}>
                    <Ionicons
                      name={item.icon as React.ComponentProps<typeof Ionicons>['name']}
                      size={14}
                      color={theme.secondary}
                    />
                  </View>
                  <Text style={[styles.listText, softText.body]}>{item.label}</Text>
                </View>
              ))}
            </View>

            <Text style={[styles.priceLine, { color: theme.text }]}>
              {shopItem?.real_money_display_price ?? pack.priceDisplay}
            </Text>
            <Text style={[styles.shopItemBlurb, { color: theme.textMuted }]}>
              {pack.marketingSubtitle}
            </Text>

            {!owned ? (
              <>
                <PremiumPackNeonGlow
                  themeKey={pack.themeKey}
                  variant="cta"
                  active={canPurchase}
                  borderRadius={borderRadius.button}
                >
                  <Pressable
                    disabled={purchasing || !canPurchase}
                    onPress={() => void handlePurchase()}
                    style={[styles.cta, primaryBtn, { opacity: purchasing || !canPurchase ? 0.65 : 1 }]}
                  >
                    {purchasing ? (
                      <ActivityIndicator color={getThemedButtonTextColor(theme, 'primary')} />
                    ) : (
                      <Text style={[styles.ctaText, { color: getThemedButtonTextColor(theme, 'primary') }]}>
                        {canPurchase ? `Purchase ${pack.priceDisplay}` : 'Purchase unavailable on this platform'}
                      </Text>
                    )}
                  </Pressable>
                </PremiumPackNeonGlow>
                {roleAdmin ? (
                  <Pressable
                    disabled={granting}
                    onPress={() => void handleAdminGrant()}
                    style={[styles.secondaryCta, { borderColor: theme.border }]}
                  >
                    {granting ? (
                      <ActivityIndicator color={theme.textMuted} />
                    ) : (
                      <Text style={[styles.secondaryCtaText, { color: theme.textMuted }]}>
                        Grant to account (Admin QA)
                      </Text>
                    )}
                  </Pressable>
                ) : null}
              </>
            ) : (
              <PremiumPackNeonGlow
                themeKey={pack.themeKey}
                variant="cta"
                active={!isActiveOwned}
                borderRadius={borderRadius.button}
              >
                <Pressable
                  disabled={isActiveOwned}
                  onPress={() => void handleApplyOwnedTheme()}
                  style={[styles.cta, primaryBtn, { opacity: isActiveOwned ? 0.65 : 1 }]}
                >
                  <Text style={[styles.ctaText, { color: getThemedButtonTextColor(theme, 'primary') }]}>
                    {isActiveOwned ? `${pack.name} Theme Equipped` : 'Equip Theme Only'}
                  </Text>
                </Pressable>
              </PremiumPackNeonGlow>
            )}

            <Text style={[styles.safetyNote, { color: theme.textMuted }]}>
              {owned
                ? 'Theme, banner, and border equip independently in Customize My Pulse.'
                : 'One purchase unlocks all three — theme, banner, and legendary border — each in its own Customize section.'}
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: borderRadius.sheet,
    borderTopRightRadius: borderRadius.sheet,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetWash: { ...StyleSheet.absoluteFillObject },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sheetTitleCol: { flex: 1, paddingRight: spacing.md },
  sheetTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  sheetSubtitle: { fontSize: 13, lineHeight: 18, marginTop: 4, fontWeight: '600' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: '#FFF7FF', fontSize: 10, fontWeight: '800' },
  badgeTextOutline: { fontSize: 10, fontWeight: '800' },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  body: { fontSize: 13, lineHeight: 19 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: spacing.xs,
  },
  caption: { fontSize: 12, lineHeight: 17 },
  borderShowcase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  borderIdentity: { flex: 1, minWidth: 0, gap: 4 },
  borderNameLine: { fontSize: 15, fontWeight: '800' },
  borderHandleLine: { fontSize: 12, fontWeight: '700' },
  legendPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 4,
  },
  legendPillText: { fontSize: 10, fontWeight: '800' },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  chipGlowWrap: { alignSelf: 'flex-start' },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  chipText: { fontSize: 11, fontWeight: '700' },
  listCard: { borderRadius: borderRadius.lg, padding: spacing.md, gap: spacing.sm },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  listIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listText: { flex: 1, fontSize: 13, lineHeight: 18 },
  priceLine: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  shopItemBlurb: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.xs,
  },
  cta: {
    borderRadius: borderRadius.button,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  ctaText: { fontSize: 15, fontWeight: '800' },
  secondaryCta: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryCtaText: { fontSize: 13, fontWeight: '700' },
  safetyNote: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
