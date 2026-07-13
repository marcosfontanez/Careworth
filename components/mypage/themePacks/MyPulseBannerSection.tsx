import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useAuth } from '@/contexts/AuthContext';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useThemePackEntitlements } from '@/hooks/useThemePackEntitlements';
import { useToast } from '@/components/ui/Toast';
import { PackBannerPreview } from '@/components/mypage/themePacks/PackBannerPreview';
import { getPremiumBannerCatalogEntry } from '@/lib/customization/packAssetCatalog';
import {
  isThemePackProfileBannerKey,
  PROFILE_BANNER_THEME_GRADIENT_KEY,
  type ProfileBannerKey,
} from '@/lib/customization/profileBanners';
import { isThemePackOwned } from '@/lib/customization/themeEntitlements';
import { persistBannerSelectionToCache } from '@/lib/customization/restoreCustomizationFromCache';
import { THEME_PACKS, type ThemePackBannerKey } from '@/theme/themePacks';
import { profilesService } from '@/services/supabase';
import { borderRadius, spacing } from '@/theme';
import { pulseImageListThumbProps } from '@/lib/pulseImage';

type Props = {
  bannerPreview: string | null;
  fallbackBannerUrl: string;
  activePackBannerKey?: ThemePackBannerKey | null;
  themeGradientBannerActive: boolean;
  uploadingBanner?: boolean;
  onPickCustomPhoto: () => void;
  onSelectionChanged?: () => void;
  labelColor?: string;
  sublabelColor?: string;
  chevronColor?: string;
  dividerColor?: string;
};

function activeBannerLabel(
  activePackBannerKey: ThemePackBannerKey | null | undefined,
  themeGradientBannerActive: boolean,
  customPhotoActive: boolean,
): string {
  if (activePackBannerKey) {
    return getPremiumBannerCatalogEntry(activePackBannerKey).name;
  }
  if (themeGradientBannerActive) return 'Theme gradient';
  if (customPhotoActive) return 'Custom photo';
  return 'Theme gradient';
}

/**
 * Collapsible banner chooser — one row in CustomizeRowsCard, expands to options.
 */
export function MyPulseBannerSection({
  bannerPreview,
  fallbackBannerUrl,
  activePackBannerKey = null,
  themeGradientBannerActive,
  uploadingBanner = false,
  onPickCustomPhoto,
  onSelectionChanged,
  labelColor,
  sublabelColor,
  chevronColor,
  dividerColor,
}: Props) {
  const toast = useToast();
  const { user, applyProfilePatch } = useAuth();
  const { currentTheme: theme, clearStaffPreview } = useAppTheme();
  const { ownedPackKeys } = useThemePackEntitlements();
  const [expanded, setExpanded] = useState(false);

  const packBannerActive = Boolean(activePackBannerKey);
  const customPhotoActive =
    !packBannerActive && !themeGradientBannerActive && Boolean(bannerPreview);

  const activeLabel = useMemo(
    () => activeBannerLabel(activePackBannerKey, themeGradientBannerActive, customPhotoActive),
    [activePackBannerKey, customPhotoActive, themeGradientBannerActive],
  );

  const selectThemeGradient = async () => {
    if (!user?.id || themeGradientBannerActive) return;
    void clearStaffPreview();
    const ok = await profilesService.updateSelectedBannerKey(
      user.id,
      PROFILE_BANNER_THEME_GRADIENT_KEY,
    );
    if (ok) {
      applyProfilePatch({ selectedBannerKey: PROFILE_BANNER_THEME_GRADIENT_KEY });
      void persistBannerSelectionToCache(user.id, PROFILE_BANNER_THEME_GRADIENT_KEY);
      onSelectionChanged?.();
      return;
    }
    toast.show('Could not save theme gradient. Run migration 319 in Supabase SQL Editor.', 'error');
  };

  const selectPackBanner = async (bannerKey: ThemePackBannerKey) => {
    const pack = THEME_PACKS.find((p) => p.bannerKey === bannerKey);
    const packOwned = pack ? isThemePackOwned(pack.packKey, { ownedPackKeys }) : false;
    if (!packOwned) {
      toast.show(`Unlock the ${pack?.name ?? 'theme'} pack to use this banner.`, 'info');
      return;
    }
    if (!user?.id || activePackBannerKey === bannerKey) return;
    void clearStaffPreview();
    const ok = await profilesService.updateSelectedBannerKey(user.id, bannerKey);
    if (ok) {
      applyProfilePatch({ selectedBannerKey: bannerKey });
      void persistBannerSelectionToCache(user.id, bannerKey);
      onSelectionChanged?.();
      return;
    }
    toast.show('Could not equip pack banner. Confirm migrations 317–319 ran and you own the pack.', 'error');
  };

  const headerThumb = packBannerActive && activePackBannerKey ? (
    <PackBannerPreview
      bannerKey={activePackBannerKey}
      height={40}
      borderRadius={borderRadius.sm}
      animate
    />
  ) : themeGradientBannerActive ? (
    <LinearGradient
      colors={[theme.pageGradient[0], theme.pageGradient[1], `${theme.primary}55`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.headerThumb}
    />
  ) : uploadingBanner ? (
    <View style={[styles.headerThumb, styles.uploadingThumb]}>
      <ActivityIndicator color={theme.secondary} size="small" />
    </View>
  ) : (
    <Image
      source={{ uri: bannerPreview ?? fallbackBannerUrl }}
      style={styles.headerThumb}
      contentFit="cover"
      {...pulseImageListThumbProps}
    />
  );

  return (
    <View>
      <Pressable
        style={styles.headerRow}
        onPress={() => setExpanded((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`My Pulse Banner. ${activeLabel}. ${expanded ? 'Collapse' : 'Expand'} banner options.`}
      >
        <View
          style={[
            styles.iconBubble,
            {
              backgroundColor: `${theme.primary}22`,
              borderColor: `${theme.secondary}55`,
            },
          ]}
        >
          <Ionicons name="image-outline" size={18} color={theme.secondary} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={[styles.headerLabel, labelColor ? { color: labelColor } : null]} numberOfLines={1}>
            My Pulse Banner
          </Text>
          <Text
            style={[styles.headerSub, sublabelColor ? { color: sublabelColor } : null]}
            numberOfLines={1}
          >
            {activeLabel}
          </Text>
        </View>
        <View style={styles.headerRight}>{headerThumb}</View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={chevronColor ?? 'rgba(148,163,184,0.85)'}
        />
      </Pressable>

      {expanded ? (
        <View style={styles.optionsWrap}>
          <BannerOption
            label="Custom photo"
            sublabel={customPhotoActive ? 'Active' : 'Your upload'}
            active={customPhotoActive}
            theme={theme}
            onPress={uploadingBanner ? undefined : onPickCustomPhoto}
            disabled={uploadingBanner}
          >
            {uploadingBanner ? (
              <View style={styles.optionUploading}>
                <ActivityIndicator color={theme.secondary} />
              </View>
            ) : (
              <Image
                source={{ uri: bannerPreview ?? fallbackBannerUrl }}
                style={styles.optionThumb}
                contentFit="cover"
                {...pulseImageListThumbProps}
              />
            )}
          </BannerOption>

          <BannerOption
            label="Theme gradient"
            sublabel={themeGradientBannerActive ? 'Active' : 'Uses your app theme colors'}
            active={themeGradientBannerActive}
            theme={theme}
            onPress={() => void selectThemeGradient()}
          >
            <LinearGradient
              colors={[theme.pageGradient[0], theme.pageGradient[1], `${theme.primary}55`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.optionThumb}
            />
          </BannerOption>

          {THEME_PACKS.map((pack) => {
            const banner = getPremiumBannerCatalogEntry(pack.bannerKey);
            const packOwned = isThemePackOwned(pack.packKey, { ownedPackKeys });
            const isActive = activePackBannerKey === pack.bannerKey;
            return (
              <BannerOption
                key={pack.bannerKey}
                label={banner.name}
                sublabel={
                  !packOwned
                    ? `Unlock with ${pack.name}`
                    : isActive
                      ? 'Active'
                      : 'Legendary · Pack'
                }
                active={isActive}
                theme={theme}
                onPress={() => void selectPackBanner(pack.bannerKey)}
                disabled={!packOwned && !isActive}
                dimmed={!packOwned}
              >
                <PackBannerPreview
                  bannerKey={pack.bannerKey}
                  height={56}
                  borderRadius={borderRadius.sm}
                  animate={packOwned || isActive}
                />
              </BannerOption>
            );
          })}
        </View>
      ) : null}

      {dividerColor ? <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} /> : null}
    </View>
  );
}

function BannerOption({
  label,
  sublabel,
  active,
  theme,
  onPress,
  disabled,
  dimmed,
  children,
}: {
  label: string;
  sublabel: string;
  active: boolean;
  theme: { text: string; textMuted: string; secondary: string; border: string; card: string };
  onPress?: () => void;
  disabled?: boolean;
  dimmed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      style={[
        styles.option,
        {
          borderColor: active ? theme.secondary : theme.border,
          backgroundColor: theme.card,
          opacity: dimmed ? 0.55 : 1,
        },
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      <View style={styles.optionThumbWrap}>{children}</View>
      <View style={styles.optionCopy}>
        <Text style={[styles.optionLabel, { color: theme.text }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.optionSub, { color: theme.textMuted }]} numberOfLines={1}>
          {sublabel}
        </Text>
      </View>
      {active ? <Ionicons name="checkmark-circle" size={18} color={theme.secondary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1, minWidth: 0 },
  headerLabel: { fontSize: 15, fontWeight: '800', color: '#F8FAFC' },
  headerSub: { fontSize: 12, marginTop: 2, color: 'rgba(148,163,184,0.92)' },
  headerRight: { marginRight: 2 },
  headerThumb: {
    width: 56,
    height: 36,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  uploadingThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  optionsWrap: {
    gap: spacing.sm,
    paddingLeft: 48,
    paddingBottom: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  optionThumbWrap: {
    width: 88,
    height: 56,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  optionThumb: { width: '100%', height: '100%' },
  optionUploading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  optionCopy: { flex: 1, minWidth: 0 },
  optionLabel: { fontSize: 13, fontWeight: '800' },
  optionSub: { fontSize: 11, marginTop: 2 },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
});
