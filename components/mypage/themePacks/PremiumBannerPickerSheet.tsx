import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useThemePackEntitlements } from '@/hooks/useThemePackEntitlements';
import { useToast } from '@/components/ui/Toast';
import { getPremiumBannerCatalogEntry } from '@/lib/customization/packAssetCatalog';
import { isThemePackOwned } from '@/lib/customization/themeEntitlements';
import {
  isThemePackProfileBannerKey,
  PROFILE_BANNER_THEME_GRADIENT_KEY,
  type ProfileBannerKey,
} from '@/lib/customization/profileBanners';
import { persistBannerSelectionToCache } from '@/lib/customization/restoreCustomizationFromCache';
import { PackBannerPreview } from '@/components/mypage/themePacks/PackBannerPreview';
import { Retro80sThemedButton } from '@/components/theme/retro80s/Retro80sThemedControl';
import { HealthcareHorrorStoriesThemedButton } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesThemedControl';
import { isHealthcareHorrorStoriesThemeKey, isRetro80sThemeKey } from '@/theme/appThemes';
import { THEME_PACKS, type ThemePackBannerKey } from '@/theme/themePacks';
import { profilesService } from '@/services/supabase';
import { borderRadius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  hasCustomUpload: boolean;
  selectedBannerKey?: ProfileBannerKey | null;
  onPickCustomPhoto: () => void;
  onBannerSelectionChanged?: () => void;
};

function PackBannerButton({
  theme,
  label,
  onPress,
  disabled,
}: {
  theme: ReturnType<typeof useAppTheme>['currentTheme'];
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  if (isRetro80sThemeKey(theme.key)) {
    return (
      <Retro80sThemedButton
        theme={theme}
        label={label}
        onPress={onPress}
        disabled={disabled}
        style={{ marginTop: spacing.sm, opacity: disabled ? 0.65 : 1 }}
      />
    );
  }
  if (isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return (
      <HealthcareHorrorStoriesThemedButton
        theme={theme}
        label={label}
        onPress={onPress}
        disabled={disabled}
        style={{ marginTop: spacing.sm, opacity: disabled ? 0.65 : 1 }}
      />
    );
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.fallbackBtn,
        { borderColor: theme.border, backgroundColor: theme.card, opacity: disabled ? 0.65 : 1 },
      ]}
    >
      <Text style={{ color: theme.text, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

/**
 * Premium banner picker — catalog in lib/customization/packAssetCatalog.ts.
 * Owned pack selections persist to profiles.selected_banner_key.
 */
export function PremiumBannerPickerSheet({
  visible,
  onClose,
  hasCustomUpload,
  selectedBannerKey,
  onPickCustomPhoto,
  onBannerSelectionChanged,
}: Props) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user, applyProfilePatch } = useAuth();
  const { currentTheme: theme, staffUsePackBanner, setStaffPackBannerActive, staffPreviewBannerKey } =
    useAppTheme();
  const { ownedPackKeys } = useThemePackEntitlements();
  const entitlementCtx = { ownedPackKeys };

  const activePackBannerKey: ThemePackBannerKey | null = (() => {
    if (staffUsePackBanner && staffPreviewBannerKey) {
      return staffPreviewBannerKey;
    }
    if (selectedBannerKey && isThemePackProfileBannerKey(selectedBannerKey)) {
      return selectedBannerKey;
    }
    return null;
  })();

  const themeGradientActive = selectedBannerKey === PROFILE_BANNER_THEME_GRADIENT_KEY;
  const customPhotoActive =
    !activePackBannerKey && !themeGradientActive && Boolean(hasCustomUpload);

  const selectPackBanner = async (bannerKey: ThemePackBannerKey) => {
    const pack = THEME_PACKS.find((p) => p.bannerKey === bannerKey);
    const packOwned = pack ? isThemePackOwned(pack.packKey, entitlementCtx) : false;
    if (!packOwned || !user?.id || activePackBannerKey === bannerKey) return;
    void setStaffPackBannerActive(false);
    const ok = await profilesService.updateSelectedBannerKey(user.id, bannerKey);
    if (ok) {
      applyProfilePatch({ selectedBannerKey: bannerKey });
      void persistBannerSelectionToCache(user.id, bannerKey);
      onBannerSelectionChanged?.();
      onClose();
      return;
    }
    toast.show('Could not save pack banner. Run migration 317 if this is your first theme pack setup.', 'error');
  };

  const selectThemeGradient = async () => {
    if (!user?.id || themeGradientActive) return;
    void setStaffPackBannerActive(false);
    const ok = await profilesService.updateSelectedBannerKey(
      user.id,
      PROFILE_BANNER_THEME_GRADIENT_KEY,
    );
    if (ok) {
      applyProfilePatch({ selectedBannerKey: PROFILE_BANNER_THEME_GRADIENT_KEY });
      void persistBannerSelectionToCache(user.id, PROFILE_BANNER_THEME_GRADIENT_KEY);
      onBannerSelectionChanged?.();
      onClose();
      return;
    }
    toast.show('Could not save theme gradient. Run migration 319 in Supabase SQL Editor.', 'error');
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
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>My Pulse Banner</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={theme.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.lead, { color: theme.textMuted }]}>
            Choose a premium pack banner, your own photo, or a theme gradient. Pack banners equip
            independently from your app theme.
          </Text>

          <ScrollView contentContainerStyle={styles.scroll}>
            <Pressable
              style={[
                styles.option,
                {
                  borderColor: customPhotoActive ? theme.secondary : theme.border,
                  backgroundColor: theme.card,
                },
              ]}
              onPress={() => {
                onPickCustomPhoto();
                onClose();
              }}
            >
              <Ionicons name="image-outline" size={20} color={theme.secondary} />
              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.text }]}>Custom photo</Text>
                <Text style={[styles.optionSub, { color: theme.textMuted }]}>
                  {customPhotoActive
                    ? 'Currently active'
                    : hasCustomUpload
                      ? 'Use your uploaded banner'
                      : 'Upload from gallery'}
                </Text>
              </View>
              {customPhotoActive ? (
                <Ionicons name="checkmark-circle" size={20} color={theme.success} />
              ) : null}
            </Pressable>

            <Pressable
              style={[
                styles.option,
                {
                  borderColor: themeGradientActive ? theme.secondary : theme.border,
                  backgroundColor: theme.card,
                },
              ]}
              onPress={() => void selectThemeGradient()}
            >
              <Ionicons name="color-wand-outline" size={20} color={theme.textMuted} />
              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.text }]}>Theme gradient</Text>
                <Text style={[styles.optionSub, { color: theme.textMuted }]}>
                  {themeGradientActive ? 'Currently active' : 'Use your active theme background'}
                </Text>
              </View>
              {themeGradientActive ? (
                <Ionicons name="checkmark-circle" size={20} color={theme.success} />
              ) : null}
            </Pressable>

            {THEME_PACKS.map((pack) => {
              const banner = getPremiumBannerCatalogEntry(pack.bannerKey);
              const packOwned = isThemePackOwned(pack.packKey, entitlementCtx);
              const isActive = activePackBannerKey === pack.bannerKey;
              return (
                <View
                  key={pack.bannerKey}
                  style={[styles.packCard, { borderColor: theme.border, backgroundColor: theme.cardAlt }]}
                >
                  <View style={styles.packCardTop}>
                    <Text style={[styles.optionTitle, { color: theme.text }]}>{banner.name}</Text>
                    <View style={[styles.legendPill, { borderColor: theme.secondary }]}>
                      <Text style={[styles.legendText, { color: theme.secondary }]}>Legendary · Pack</Text>
                    </View>
                  </View>
                  <PackBannerPreview
                    bannerKey={pack.bannerKey}
                    height={120}
                    borderRadius={borderRadius.lg}
                    animate
                  />
                  <Text style={[styles.optionSub, { color: theme.textMuted, marginTop: spacing.sm }]}>
                    {banner.description}
                  </Text>
                  <PackBannerButton
                    theme={theme}
                    label={
                      !packOwned
                        ? `Unlock with ${pack.name}`
                        : isActive
                          ? `Using ${pack.shortLabel} Banner`
                          : `Use ${pack.shortLabel} Banner`
                    }
                    onPress={packOwned ? () => void selectPackBanner(pack.bannerKey) : undefined}
                    disabled={!packOwned || isActive}
                  />
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: borderRadius.sheet,
    borderTopRightRadius: borderRadius.sheet,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  lead: { fontSize: 13, lineHeight: 18, marginTop: spacing.sm, marginBottom: spacing.md },
  scroll: { gap: spacing.sm, paddingBottom: spacing.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  optionCopy: { flex: 1 },
  optionTitle: { fontSize: 15, fontWeight: '800' },
  optionSub: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  packCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  packCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  legendPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  legendText: { fontSize: 10, fontWeight: '800' },
  fallbackBtn: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
