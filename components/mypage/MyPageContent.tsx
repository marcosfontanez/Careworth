/**
 * Single source of truth for PulseVerse My Pulse layout (live profile + posts).
 *
 * Uses {@link PVPageBackground} for the same screen shell as Circles Discover.
 * Major blocks (search, stats, visitor CTAs, Current Vibe, My Pulse rail, Media Hub)
 * sit on {@link MyPulseGlassPanel} frosted glass for consistency with Creator Hub / Shop.
 *
 * Layout (top → bottom):
 *   1. Owner: search bar above banner; notifications + menu on banner top-right
 *   2. Banner + floating back (visitors only — menu on banner top-right)
 *   3. Profile Header — banner-bottom name/handle; avatar row with neon tags + intro
 *   3. PulseStatsRow — three boxed cards (Followers · Following · Pulse Score)
 *   4. Visitor actions (Follow / Message / Share) — visitors only
 *   5. Current Vibe music player (owners can hide via Customize)
 *   6. Pulse Board — visitor shoutouts (floating glass board)
 *   7. My Pulse (composer chips + rolling 5 cards)
 *   8. Media Hub (videos / favorites / photos strip)
 *   9. Pulse Snapshot — owner-only private insights (last section)
 */
import React, { useMemo, useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActionSheetIOS,
  Platform,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  borderRadius,
  typography,
  spacing,
  layout,
  tabBarScrollPaddingBottom,
  touchTarget,
  shadows,
  pulseverse,
  rhythm,
} from '@/theme';
import { profileHandleDisplay } from '@/utils/profileHandle';
import { buildNeonPillTags } from '@/lib/buildNeonPillTags';
import { shareProfile } from '@/lib/share';
import { AvatarDisplay, pulseFrameFromUser } from '@/components/profile/AvatarBuilder';
import { FeaturedSoundCard } from '@/components/mypage/FeaturedSoundCard';
import { PulseBoardSection } from '@/components/mypage/PulseBoardSection';
import {
  PulseWeeklyRecapCard,
  pulseWeeklyRecapFeatureHint,
} from '@/components/mypage/PulseWeeklyRecapCard';
import { MediaHubSection } from '@/components/mypage/MediaHubSection';
import { useUnreadCount, useLinkedPostsMap } from '@/hooks/useQueries';
import { ProfileNeonPills } from '@/components/mypage/ProfileNeonPills';
import { MyPulseSection } from '@/components/mypage/MyPulseSection';
import { MyPulseIntroLine } from '@/components/mypage/MyPulseIntroLine';
import { PulseStatsRow } from '@/components/mypage/PulseStatsRow';
import { PVPageBackground } from '@/components/pv/PVPageBackground';
import { PVSearchBarTrigger } from '@/components/pv/PVSearchBar';
import type { Post, ProfileUpdate, UserProfile } from '@/types';
import { postHasDemoCatalogMedia } from '@/utils/postPreviewMedia';
import {
  canVisitorViewPulseBoard,
  isPulseBoardEnabled,
  shouldShowPulseBoardSection,
} from '@/lib/pulseBoardVisibility';
import { canVisitorSeeProfilePosts } from '@/utils/mypagePosts';
import type { ProfileContentBlockState } from '@/utils/mypagePosts';
import { MyPulseGlassPanel } from '@/components/mypage/MyPulseGlassPanel';
import { PulsePhotoViewerProvider } from '@/contexts/PulsePhotoViewerContext';
import { useToast } from '@/components/ui/Toast';
import { useScrollInteractionGate } from '@/hooks/useScrollInteractionGate';
import { useOwnerEquippedBannerKey } from '@/hooks/useOwnerEquippedBannerKey';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useMyPulseSurfaceTheme, ProfileRenderThemeProvider } from '@/contexts/ProfileRenderThemeContext';
import { getAppThemeByKey, isLightAppThemeKey, resolveAppThemeKey, type AppTheme, type FreeAppThemeKey } from '@/theme/appThemes';
import { resolveProfileRenderThemeKey } from '@/lib/profileRenderTheme';
import { resolveProfileBanner } from '@/lib/customization/profileBanners';
import { resolveProfileAvatarFrame } from '@/lib/customization/premiumPackBorders';
import { ProfileBannerRenderer } from '@/components/mypage/themePacks/ProfileBannerRenderer';
import {
  resolvePulseRingRaster,
  rasterRingOuterBoxSide,
} from '@/lib/pulseRingRasterAssets';
import {
  isSharkWeekFrameSlug,
  sharkWeekAvatarPlacement,
  sharkWeekOuterBoxFromPhoto,
} from '@/lib/borders/sharkWeekConfig';
import type { PulseAvatarRingStyle } from '@/components/profile/AvatarBuilder';

/**
 * Compact hero avatar for My Pulse. Deliberately smaller than tab profile so
 * it can sit high on the banner and leave horizontal room for neon tags /
 * intro to its right (mock-accurate layout).
 */
const MY_PULSE_AVATAR_SIZE = 88;
/**
 * Raster ring PNGs are square with transparent padding; reclaim a slice of that
 * dead space for the tag/intro column without overlapping the visible ring art.
 */
const PROFILE_AVATAR_RING_LAYOUT_OVERLAP = 24;
/** How far the avatar row overlaps the banner bottom — info column offsets by this. */
const PROFILE_ROW_BANNER_OVERLAP = 56;

/** Matches {@link AvatarDisplay} outer box — layout only, no caption band. */
function myPulseAvatarOuterBox(
  size: number,
  pulseFrame: PulseAvatarRingStyle | null | undefined,
): number {
  if (isSharkWeekFrameSlug(pulseFrame?.slug)) {
    return sharkWeekOuterBoxFromPhoto(size);
  }
  const { source, innerOpeningFrac } = resolvePulseRingRaster(pulseFrame ?? null);
  const useRasterRing = source != null;
  const outerPadLegacy = pulseFrame ? 8 : 6;
  return useRasterRing
    ? rasterRingOuterBoxSide(size, innerOpeningFrac)
    : size + outerPadLegacy;
}
/** Pause header border FX once the avatar band scrolls mostly off-screen. */
const MY_PULSE_HEADER_MOTION_CUTOFF = MY_PULSE_AVATAR_SIZE + 168;

const MY_PULSE_PANEL = {
  padding: rhythm.myPulsePanelPadding,
  blurIntensity: rhythm.myPulsePanelBlur,
  themed: true,
} as const;

/** Native blur is costly on Android and while the page is scrolling. */
function myPulsePanelBlurEnabled(isScrolling: boolean): boolean {
  return Platform.OS === 'ios' && !isScrolling;
}

export type MyPageContentProps = {
  user: UserProfile;
  profileUpdates: ProfileUpdate[];
  userPosts: Post[] | undefined;
  isOwner: boolean;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onMessage?: () => void;
  onBlock?: () => void;
  /** Visitor: report this profile (moderation). */
  onReport?: () => void;
  /**
   * Auto-open the PulseHistorySheet on first mount — set from a deep-link
   * query param (e.g. a tier-up notification tapping through to
   * `/profile/:id?openPulseHistory=1`).
   */
  initialOpenPulseHistory?: boolean;
  /**
   * When true, the auto-opened history sheet also shows a prominent
   * "Share my tier" card at the top — set only by the tier-up
   * notification deep-link (`...&tierUp=1`). Regular taps on the pill
   * just open the sheet without the celebration card.
   */
  highlightShareTier?: boolean;
  /** Visitor: opt-in bell — notify when this user posts new content. */
  creatorPostNotificationsOn?: boolean;
  /** Persist the new opt-in state; MyPageContent shows success/error toasts after this resolves. */
  onToggleCreatorPostNotifications?: (nextEnabled: boolean) => Promise<void>;
  creatorPostNotificationsBusy?: boolean;
  /** Visitor: open Pulse Shop creator gifts (Sparks) for this profile. */
  onOpenCreatorGifts?: () => void;
  /** When false, content surfaces (My Pulse, Media Hub, vibe, pulse history) are locked for visitors. */
  profileContentVisible?: boolean;
  blockRelationship?: ProfileContentBlockState;
  /** Owner: block a Pulse Board commenter by user id. */
  onBlockBoardUser?: (userId: string) => void | Promise<void>;
  /** Optional explicit public profile theme override (visitor rendering). */
  profileThemeKey?: FreeAppThemeKey;
  /** Pre-resolved theme object for profile surfaces (optional). */
  renderTheme?: AppTheme;
};

export function MyPageContent(props: MyPageContentProps) {
  const { selectedThemeKey, staffPreviewThemeKey, profilePremiumThemeKey, currentTheme } =
    useAppTheme();
  const surfaceTheme = useMemo(() => {
    if (props.renderTheme) return props.renderTheme;
    if (props.isOwner) {
      if (staffPreviewThemeKey) return getAppThemeByKey(staffPreviewThemeKey);
      // Owner My Pulse must follow the equipped app theme store — profile rows can lag
      // (free profile_theme_key + premium app equip) after logout/login.
      if (profilePremiumThemeKey) return getAppThemeByKey(profilePremiumThemeKey);
      return currentTheme;
    }
    const key = props.profileThemeKey
      ? resolveAppThemeKey(props.profileThemeKey)
      : resolveProfileRenderThemeKey(props.user, {
          isOwner: false,
          viewerSelectedThemeKey: selectedThemeKey,
          staffPreviewThemeKey: null,
        });
    return getAppThemeByKey(key);
  }, [
    props.renderTheme,
    props.profileThemeKey,
    props.user,
    props.isOwner,
    selectedThemeKey,
    staffPreviewThemeKey,
    profilePremiumThemeKey,
    currentTheme,
  ]);

  return (
    <ProfileRenderThemeProvider theme={surfaceTheme}>
      <MyPageContentInner {...props} />
    </ProfileRenderThemeProvider>
  );
}

function MyPageContentInner({
  user,
  profileUpdates,
  userPosts,
  isOwner,
  isFollowing,
  onToggleFollow,
  onMessage,
  onBlock,
  onReport,
  initialOpenPulseHistory = false,
  highlightShareTier = false,
  creatorPostNotificationsOn = false,
  onToggleCreatorPostNotifications,
  creatorPostNotificationsBusy = false,
  onOpenCreatorGifts,
  profileContentVisible,
  blockRelationship = 'none',
  onBlockBoardUser,
}: MyPageContentProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { staffPreview } = useAppTheme();
  const equippedBannerKey = useOwnerEquippedBannerKey(isOwner, user.selectedBannerKey);
  const theme = useMyPulseSurfaceTheme();
  // Only query unread notifications for owners — visitors shouldn't trigger
  // a server round-trip when visiting another user's Pulse page.
  const { data: unreadCountRaw } = useUnreadCount();
  const unreadCount = isOwner ? unreadCountRaw ?? 0 : 0;

  const goToNotifications = useCallback(() => {
    router.push('/notifications');
  }, [router]);

  const visitorContentVisible =
    profileContentVisible ??
    canVisitorSeeProfilePosts(user, isOwner, { blockRelationship });

  const pulseBoardBlockRelationship =
    blockRelationship === 'viewer_blocked' ||
    blockRelationship === 'blocked_by_viewer' ||
    blockRelationship === 'none'
      ? blockRelationship
      : 'unknown';

  const showPulseBoardSection = shouldShowPulseBoardSection(user, isOwner, {
    blockRelationship: pulseBoardBlockRelationship,
  });

  const pulseBoardVisibleToVisitor = canVisitorViewPulseBoard(user, isOwner, {
    blockRelationship: pulseBoardBlockRelationship,
  });

  const postsVisibleOnProfile = useMemo(() => {
    const posts = userPosts ?? [];
    if (!visitorContentVisible) return [];
    return posts.filter((p) => !postHasDemoCatalogMedia(p));
  }, [userPosts, visitorContentVisible]);

  const pulseUpdatesForVisitor = visitorContentVisible ? profileUpdates : [];

  /**
   * Pins can link to ANY post — my own or someone else's. Collect the ids
   * that aren't already in `userPosts` and fan them out via `useLinkedPostsMap`
   * so Clip cards can show the original post's thumbnail, live like/comment
   * counts, and (most importantly) make the whole pin feel like a pointer
   * into the feed rather than a freshly-authored detail card. Without this
   * fetch, pins of other creators' posts display the static "0 likes, 0
   * comments" fallback that makes viewers think the pin is a new post.
   */
  const foreignLinkedIds = useMemo(() => {
    const mine = new Set((userPosts ?? []).map((p) => p.id));
    const out: string[] = [];
    for (const u of pulseUpdatesForVisitor) {
      const id = u.linkedPostId?.trim();
      if (!id || mine.has(id)) continue;
      out.push(id);
    }
    return out;
  }, [pulseUpdatesForVisitor, userPosts]);

  const linkedPostsMap = useLinkedPostsMap(foreignLinkedIds);

  /**
   * Resolve a linked post id → the full Post. Cards can then decide how to
   * preview it (static image vs paused first-frame video). Demo catalog
   * seeds are excluded so fake lorem posts don't leak into polished cards.
   */
  const resolveLinkedPost = useCallback(
    (postId: string) => {
      const own = (userPosts ?? []).find((x) => x.id === postId);
      const p = own ?? linkedPostsMap.get(postId);
      if (!p || postHasDemoCatalogMedia(p)) return undefined;
      return p;
    },
    [userPosts, linkedPostsMap],
  );

  const neonPillTags = useMemo(
    () => buildNeonPillTags({ identityTags: user.identityTags }),
    [user.identityTags],
  );
  const bannerResolution = useMemo(
    () =>
      resolveProfileBanner({
        bannerUrl: user.bannerUrl,
        equippedBannerKey,
        staffPreview: isOwner ? staffPreview : null,
        isOwner,
      }),
    [user.bannerUrl, equippedBannerKey, isOwner, staffPreview],
  );
  const previewAvatarFrame = useMemo(
    () =>
      resolveProfileAvatarFrame({
        equippedFrame: user.pulseAvatarFrame,
        staffPreview: isOwner ? staffPreview : null,
        isOwner,
      }),
    [user.pulseAvatarFrame, isOwner, staffPreview],
  );
  const displayPulseFrame = pulseFrameFromUser(previewAvatarFrame);
  const avatarOuterBox = useMemo(
    () => myPulseAvatarOuterBox(MY_PULSE_AVATAR_SIZE, displayPulseFrame),
    [displayPulseFrame],
  );
  const avatarRingInset = (avatarOuterBox - MY_PULSE_AVATAR_SIZE) / 2;
  const sharkWeekProfileBorder = isSharkWeekFrameSlug(displayPulseFrame?.slug);
  const sharkWeekAvatar = useMemo(
    () => (sharkWeekProfileBorder ? sharkWeekAvatarPlacement(avatarOuterBox) : null),
    [avatarOuterBox, sharkWeekProfileBorder],
  );
  /** Shark Week wave fins extend past the box — cap the profile-header pull-left. */
  const avatarStackMargins = useMemo(() => {
    if (!sharkWeekProfileBorder) {
      return {
        marginLeft: -avatarRingInset,
        marginRight: -Math.min(PROFILE_AVATAR_RING_LAYOUT_OVERLAP, avatarRingInset),
      };
    }
    return {
      marginLeft: -Math.min(avatarRingInset, 14) + 14,
      marginRight: -Math.min(PROFILE_AVATAR_RING_LAYOUT_OVERLAP, avatarRingInset),
    };
  }, [avatarRingInset, sharkWeekProfileBorder]);

  const openPageMenu = useCallback(() => {
    const share = () => shareProfile(user.id, user.displayName);

    if (isOwner) {
      const customize = () => router.push('/my-pulse-appearance');
      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: ['Share profile', 'Customize My Pulse', 'Settings', 'Cancel'],
            cancelButtonIndex: 3,
          },
          (i) => {
            if (i === 0) share();
            else if (i === 1) customize();
            else if (i === 2) router.push('/settings');
          },
        );
      } else {
        Alert.alert('My Pulse', undefined, [
          { text: 'Share profile', onPress: share },
          { text: 'Customize My Pulse', onPress: customize },
          { text: 'Settings', onPress: () => router.push('/settings') },
          { text: 'Cancel', style: 'cancel' },
        ]);
      }
      return;
    }

    const block = onBlock;
    const report = onReport;
    const visitorOptions: string[] = ['Share profile'];
    if (report) visitorOptions.push('Report profile');
    if (block) visitorOptions.push('Block');
    visitorOptions.push('Cancel');
    const blockIndex = block ? visitorOptions.indexOf('Block') : -1;
    const reportIndex = report ? visitorOptions.indexOf('Report profile') : -1;
    const cancelIndex = visitorOptions.length - 1;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: visitorOptions,
          cancelButtonIndex: cancelIndex,
          destructiveButtonIndex: blockIndex >= 0 ? blockIndex : undefined,
        },
        (i) => {
          if (i === 0) share();
          else if (i === reportIndex) report?.();
          else if (i === blockIndex) block?.();
        },
      );
    } else {
      Alert.alert(user.displayName, undefined, [
        { text: 'Share profile', onPress: share },
        ...(report ? [{ text: 'Report profile', onPress: report }] : []),
        ...(block ? [{ text: 'Block', style: 'destructive' as const, onPress: block }] : []),
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }, [isOwner, onBlock, onReport, router, user.displayName, user.id]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/feed');
  }, [router]);

  const handleCreatorPostNotifyPress = useCallback(async () => {
    if (!onToggleCreatorPostNotifications || creatorPostNotificationsBusy) return;
    const nextEnabled = !creatorPostNotificationsOn;
    const name = user.displayName?.trim() || 'this creator';
    try {
      await onToggleCreatorPostNotifications(nextEnabled);
      toast.show(
        nextEnabled
          ? `Notifications on — you'll be alerted when ${name} posts.`
          : `Notifications off for ${name}.`,
        'success',
      );
    } catch {
      toast.show('Could not update notifications. Try again.', 'error');
    }
  }, [
    creatorPostNotificationsBusy,
    creatorPostNotificationsOn,
    onToggleCreatorPostNotifications,
    toast,
    user.displayName,
  ]);

  /** Stack profiles (not My Pulse tab): show back to return to feed/previous. Tab owner has no back. */
  const showVisitorBack = !isOwner;

  const scrollRef = useRef<ScrollView>(null);
  const bodyScrollY = useRef(0);
  const pulseBoardRelativeY = useRef(0);
  const mediaHubRelativeY = useRef(0);
  const { isScrolling, scrollHandlers } = useScrollInteractionGate();
  const [headerVisible, setHeaderVisible] = useState(true);
  const panelBlurEnabled = myPulsePanelBlurEnabled(isScrolling);

  const myPulseScrollHandlers = useMemo(
    () => ({
      ...scrollHandlers,
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = e.nativeEvent.contentOffset.y;
        const nextVisible = y < MY_PULSE_HEADER_MOTION_CUTOFF;
        setHeaderVisible((prev) => (prev === nextVisible ? prev : nextVisible));
      },
    }),
    [scrollHandlers],
  );

  const scrollToTodaysPulse = useCallback(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  const scrollToPulseBoard = useCallback(() => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, bodyScrollY.current + pulseBoardRelativeY.current - spacing.md),
      animated: true,
    });
  }, []);

  const scrollToMediaHub = useCallback(() => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, bodyScrollY.current + mediaHubRelativeY.current - spacing.md),
      animated: true,
    });
  }, []);

  const photoViewerCreator = useMemo(
    () => ({
      id: user.id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
    }),
    [user.id, user.displayName, user.avatarUrl],
  );

  return (
    <PulsePhotoViewerProvider creator={photoViewerCreator}>
    <PVPageBackground themed style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={{ paddingBottom: tabBarScrollPaddingBottom(insets.bottom) }}
        {...myPulseScrollHandlers}
      >
        {isOwner ? (
          <View
            style={{
              paddingHorizontal: layout.screenPadding,
              paddingTop: insets.top + spacing.sm,
              paddingBottom: spacing.sm,
            }}
          >
            <MyPulseGlassPanel
              padding={spacing.sm + 2}
              blurIntensity={38}
              blurEnabled={panelBlurEnabled}
              cornerRadius={borderRadius.xl + 4}
            >
              <PVSearchBarTrigger
                placeholder="Search creators, circles, tags, sounds…"
                accessibilityLabel="Open search to find creators and follow"
                onPress={() => router.push('/search')}
                themed
              />
            </MyPulseGlassPanel>
          </View>
        ) : null}
        {/* Banner: owner actions top-right; visitors get back + menu */}
        <View style={styles.coverWrap}>
          <ProfileBannerRenderer
            resolution={bannerResolution}
            theme={theme}
            style={styles.coverImg}
            imageStyle={styles.coverImgStyle}
          >
            <BannerChrome
              topInset={insets.top}
              showBack={showVisitorBack}
              actionsTop={isOwner ? spacing.sm : insets.top + spacing.sm}
              onBack={goBack}
              onMenu={openPageMenu}
              onNotifications={isOwner ? goToNotifications : undefined}
              unreadCount={unreadCount}
            />
          </ProfileBannerRenderer>
        </View>

        {/* Avatar left + tags / intro column */}
        <View
          style={[styles.profileRow, { paddingHorizontal: layout.screenPadding }]}
        >
          <View
            style={[
              styles.avatarStack,
              avatarStackMargins,
            ]}
          >
            {isOwner ? (
              <Pressable
                onPress={() => router.push('/my-pulse-appearance' as any)}
                onLongPress={() => router.push({ pathname: '/my-pulse-appearance', params: { focus: 'borders' } } as any)}
                delayLongPress={380}
                style={styles.avatarPressable}
                accessibilityRole="button"
                accessibilityHint="Customize your My Pulse look. Long press to jump to Pulse Shop borders."
              >
                <View
                  style={[
                    styles.avatarInner,
                    { width: avatarOuterBox, height: avatarOuterBox },
                  ]}
                >
                  <AvatarDisplay
                    size={MY_PULSE_AVATAR_SIZE}
                    avatarUrl={user.avatarUrl}
                    prioritizeRemoteAvatar
                    showEdit={false}
                    ringColor={colors.primary.teal}
                    pulseFrame={displayPulseFrame}
                    showOnlineDot={isOwner}
                    motionPriority="profile-header"
                    isScrolling={isScrolling}
                    headerVisible={headerVisible}
                    pauseMotion={!headerVisible}
                    debugInstanceId={user.id}
                  />
                  <View
                    style={[
                      styles.cameraFab,
                      sharkWeekAvatar
                        ? {
                            bottom: avatarOuterBox - sharkWeekAvatar.top - sharkWeekAvatar.size + 2,
                            right: avatarOuterBox - sharkWeekAvatar.left - sharkWeekAvatar.size + 2,
                          }
                        : {
                            bottom: avatarRingInset + 2,
                            right: avatarRingInset + 2,
                          },
                    ]}
                  >
                    <Ionicons name="camera" size={15} color="#FFF" />
                  </View>
                </View>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.avatarInner,
                  { width: avatarOuterBox, height: avatarOuterBox },
                ]}
              >
                <AvatarDisplay
                  size={MY_PULSE_AVATAR_SIZE}
                  avatarUrl={user.avatarUrl}
                  prioritizeRemoteAvatar
                  showEdit={false}
                  ringColor={colors.primary.teal}
                  pulseFrame={pulseFrameFromUser(user.pulseAvatarFrame)}
                  showOnlineDot={false}
                  motionPriority="profile-header"
                  isScrolling={isScrolling}
                  headerVisible={headerVisible}
                  pauseMotion={!headerVisible}
                  debugInstanceId={user.id}
                />
                {onToggleFollow ? (
                  <TouchableOpacity
                    style={[
                      styles.followFab,
                      isFollowing ? styles.followFabFollowing : styles.followFabIdle,
                    ]}
                    onPress={onToggleFollow}
                    activeOpacity={0.85}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFollowing ? `Unfollow ${user.displayName}` : `Follow ${user.displayName}`
                    }
                  >
                    <Ionicons
                      name={isFollowing ? 'checkmark' : 'add'}
                      size={16}
                      color="#FFF"
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>

          <View style={styles.infoCol}>
            <View style={styles.identityHeaderRow}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName} numberOfLines={1}>
                  {user.displayName}
                </Text>
                {user.isVerified ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary.royal} />
                ) : null}
              </View>
              <Text style={styles.handleInline} numberOfLines={1}>
                {profileHandleDisplay(user)}
              </Text>
            </View>
            <ProfileNeonPills tags={neonPillTags} style={styles.infoPillsRow} />
            {!isOwner ? (
              <View style={styles.publicThemeChip}>
                <Ionicons name="color-palette-outline" size={12} color="rgba(255,255,255,0.85)" />
                <Text style={styles.publicThemeChipText}>Theme · {theme.name}</Text>
              </View>
            ) : null}
            <MyPulseIntroLine
              user={user}
              isOwner={isOwner}
              contentVisible={visitorContentVisible}
              alignRight
            />
          </View>
        </View>

        {/* Flat 3-stat strip — glass panel allows Pulse tooltip to extend upward */}
        <View style={{ paddingHorizontal: layout.screenPadding }}>
          <MyPulseGlassPanel
            {...MY_PULSE_PANEL}
            blurEnabled={panelBlurEnabled}
            overflowVisible
            style={{ marginBottom: rhythm.sectionGap }}
          >
            <PulseStatsRow
              userId={user.id}
              displayName={user.displayName ?? user.username ?? undefined}
              isOwner={isOwner}
              followers={user.followerCount ?? 0}
              following={user.followingCount ?? 0}
              initialScore={user.pulseScoreCurrent ?? null}
              initialTier={user.pulseTier ?? null}
              initialHistoryOpen={visitorContentVisible && initialOpenPulseHistory}
              highlightShareTier={highlightShareTier}
              pulseHistoryEnabled={visitorContentVisible}
              themed
              onPressFollowers={() =>
                router.push(`/followers?userId=${user.id}&tab=followers`)
              }
              onPressFollowing={() =>
                router.push(`/followers?userId=${user.id}&tab=following`)
              }
            />
          </MyPulseGlassPanel>
        </View>

        {!isOwner ? (
          <View style={{ paddingHorizontal: layout.screenPadding, marginTop: rhythm.sectionGap }}>
            <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
              <View style={styles.visitorActions}>
                <TouchableOpacity
                  style={[
                    styles.visitorPrimaryBtn,
                    isFollowing ? styles.followBtnOutline : styles.followBtnPrimary,
                  ]}
                  onPress={onToggleFollow}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={isFollowing ? 'Unfollow' : 'Follow'}
                >
                  <Ionicons
                    name={isFollowing ? 'checkmark' : 'person-add'}
                    size={16}
                    color={isFollowing ? colors.primary.teal : '#FFF'}
                  />
                  <Text
                    style={[
                      styles.visitorPrimaryBtnText,
                      isFollowing && styles.visitorPrimaryBtnTextOutline,
                    ]}
                    numberOfLines={1}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.visitorPrimaryBtn, styles.msgBtn]}
                  onPress={onMessage}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Message"
                >
                  <Ionicons name="chatbubble-outline" size={16} color={colors.primary.teal} />
                  <Text style={[styles.visitorPrimaryBtnText, styles.msgBtnText]} numberOfLines={1}>
                    Message
                  </Text>
                </TouchableOpacity>
                {onOpenCreatorGifts ? (
                  <TouchableOpacity
                    style={styles.visitorIconChip}
                    onPress={onOpenCreatorGifts}
                    activeOpacity={0.85}
                    accessibilityLabel="Send a gift with Sparks"
                  >
                    <Ionicons name="gift-outline" size={18} color={colors.primary.teal} />
                  </TouchableOpacity>
                ) : null}
                {onToggleCreatorPostNotifications ? (
                  <TouchableOpacity
                    style={[
                      styles.visitorIconChip,
                      creatorPostNotificationsOn ? styles.visitorNotifyBtnActive : null,
                      creatorPostNotificationsBusy ? styles.visitorActionBtnDisabled : null,
                    ]}
                    onPress={() => void handleCreatorPostNotifyPress()}
                    disabled={creatorPostNotificationsBusy}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={
                      creatorPostNotificationsOn
                        ? 'Stop notifications for new posts from this user'
                        : 'Get notifications when this user posts new content'
                    }
                  >
                    <Ionicons
                      name={creatorPostNotificationsOn ? 'notifications' : 'notifications-outline'}
                      size={18}
                      color={
                        creatorPostNotificationsOn ? colors.primary.teal : colors.dark.text
                      }
                    />
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.visitorIconChip}
                  onPress={openPageMenu}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="More options"
                >
                  <Ionicons name="ellipsis-horizontal" size={18} color={colors.dark.text} />
                </TouchableOpacity>
              </View>
            </MyPulseGlassPanel>
          </View>
        ) : null}

        <View
          style={[
            styles.body,
            {
              paddingHorizontal: rhythm.pageHorizontalPaddingWide,
              gap: rhythm.myPulseSectionGap,
              paddingTop: rhythm.sectionGapLarge,
            },
          ]}
          onLayout={(e) => {
            bodyScrollY.current = e.nativeEvent.layout.y;
          }}
        >
          {visitorContentVisible && !(isOwner && user.hidePulseMusicPlayerOnMyPage) ? (
            <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
              <FeaturedSoundCard
                user={user}
                accent={pulseverse.electric}
                profileViewAutoplay
                alwaysShow={isOwner}
                motionPaused={isScrolling}
                onCustomize={
                  isOwner
                    ? () => router.push('/my-pulse-appearance?section=sound' as any)
                    : undefined
                }
              />
            </MyPulseGlassPanel>
          ) : !isOwner && !visitorContentVisible ? (
            <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
              <ProfileContentLockedNotice
                title="Current Vibe is private"
                body="This creator keeps their profile music private."
              />
            </MyPulseGlassPanel>
          ) : null}

          {showPulseBoardSection ? (
            <View
              onLayout={(e) => {
                pulseBoardRelativeY.current = e.nativeEvent.layout.y;
              }}
            >
            <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
              <PulseBoardSection
                profileOwnerId={user.id}
                profileOwnerDisplayName={user.displayName}
                isOwner={isOwner}
                contentLocked={!isOwner && !pulseBoardVisibleToVisitor}
                boardEnabled={isPulseBoardEnabled(user)}
                blockRelationship={pulseBoardBlockRelationship}
                onBlockBoardUser={isOwner ? onBlockBoardUser : undefined}
                motionPaused={isScrolling}
              />
            </MyPulseGlassPanel>
            </View>
          ) : null}

          <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
            <MyPulseSection
              updates={pulseUpdatesForVisitor}
              userId={user.id}
              readOnly={!isOwner}
              contentLocked={!isOwner && !visitorContentVisible}
              resolveLinkedPost={resolveLinkedPost}
            />
          </MyPulseGlassPanel>

          <View
            onLayout={(e) => {
              mediaHubRelativeY.current = e.nativeEvent.layout.y;
            }}
          >
          <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
            <MediaHubSection
              userId={user.id}
              userPosts={postsVisibleOnProfile}
              profileUpdates={pulseUpdatesForVisitor}
              isOwner={isOwner}
              contentLocked={!isOwner && !visitorContentVisible}
            />
          </MyPulseGlassPanel>
          </View>

          {isOwner ? (
            <MyPulseGlassPanel {...MY_PULSE_PANEL} blurEnabled={panelBlurEnabled}>
              <PulseWeeklyRecapCard
                user={user}
                profileUpdates={profileUpdates}
                isOwner={isOwner}
                onScrollToTodaysPulse={scrollToTodaysPulse}
                onScrollToPulseBoard={scrollToPulseBoard}
                onScrollToMediaHub={scrollToMediaHub}
                onFeatureMomentHint={pulseWeeklyRecapFeatureHint}
              />
            </MyPulseGlassPanel>
          ) : null}
        </View>
      </ScrollView>
    </PVPageBackground>
    </PulsePhotoViewerProvider>
  );
}

function ProfileContentLockedNotice({ title, body }: { title: string; body: string }) {
  return (
    <View style={profileLockedStyles.wrap}>
      <View style={profileLockedStyles.iconWrap}>
        <Ionicons name="lock-closed-outline" size={20} color={colors.primary.teal} />
      </View>
      <Text style={profileLockedStyles.title}>{title}</Text>
      <Text style={profileLockedStyles.body}>{body}</Text>
    </View>
  );
}

const profileLockedStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: rhythm.sectionGap,
    paddingHorizontal: rhythm.cardPaddingSmall,
    gap: spacing.xs,
    minHeight: rhythm.cardMinHeightLarge,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(20,184,166,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.subtitle,
    color: colors.dark.text,
    textAlign: 'center',
  },
  body: {
    ...typography.caption,
    color: colors.dark.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});

function BannerChrome({
  topInset,
  showBack,
  actionsTop,
  onBack,
  onMenu,
  onNotifications,
  unreadCount = 0,
  showHeaderActions = true,
}: {
  topInset: number;
  showBack: boolean;
  /** Vertical offset for bell + menu from the top edge of the banner image. */
  actionsTop: number;
  onBack: () => void;
  onMenu: () => void;
  onNotifications?: () => void;
  unreadCount?: number;
  showHeaderActions?: boolean;
}) {
  const hasBell = showHeaderActions && !!onNotifications;
  const showMenu = showHeaderActions;
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);
  const backTop = topInset + spacing.sm;

  return (
    <View style={styles.bannerChrome} pointerEvents="box-none">
      {showBack ? (
        <TouchableOpacity
          style={[
            styles.bannerIconBtn,
            styles.bannerFloat,
            { top: backTop, left: spacing.sm },
          ]}
          onPress={onBack}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>
      ) : null}

      {hasBell ? (
        <TouchableOpacity
          style={[
            styles.bannerIconBtn,
            styles.bannerFloat,
            { top: actionsTop, right: 52 },
          ]}
          onPress={onNotifications}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : 'Notifications'
          }
        >
          <Ionicons name="notifications-outline" size={22} color="#FFF" />
          {unreadCount > 0 ? (
            <View style={styles.bannerBellDot}>
              <Text style={styles.bannerBellDotText}>{badgeLabel}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}

      {showMenu ? (
        <TouchableOpacity
          style={[
            styles.bannerIconBtn,
            styles.bannerFloat,
            { top: actionsTop, right: spacing.sm },
          ]}
          onPress={onMenu}
          accessibilityLabel="More options"
        >
          <Ionicons name="ellipsis-vertical" size={22} color="#FFF" />
        </TouchableOpacity>
      ) : null}
      <View style={styles.bannerFill} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  /** Web: default scroll view can paint an opaque surface and hide {@link PVPageBackground}. */
  scrollView: { flex: 1, backgroundColor: 'transparent' },
  ownerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ownerSearchFlex: { flex: 1, minWidth: 0 },
  ownerHeaderIconBtnCompact: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ownerHeaderActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  ownerHeaderIconBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: touchTarget.min / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  headerBellDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.primary.teal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.dark.bg,
  },
  headerBellDotText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#021627',
    lineHeight: 12,
  },
  coverWrap: { width: '100%', height: 200 },
  coverImg: { flex: 1 },
  coverImgStyle: { width: '100%', height: '100%' },
  bannerChrome: {
    flex: 1,
    position: 'relative',
    justifyContent: 'space-between',
  },
  bannerFill: { flex: 1 },
  bannerFloat: {
    position: 'absolute',
    zIndex: 2,
  },
  bannerIconBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: touchTarget.min / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  bannerBellDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.primary.teal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.dark.bg,
  },
  bannerBellDotText: {
    ...typography.caption,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '800',
    color: colors.dark.text,
    letterSpacing: 0.2,
  },
  /** Name + handle — right side, below banner, clear of avatar overlap. */
  identityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    alignSelf: 'stretch',
    flexWrap: 'wrap',
    columnGap: spacing.sm,
    rowGap: 2,
    marginBottom: spacing.xs,
  },
  /**
   * Avatar + meta row. Avatar overlaps the banner; identity/tags/intro sit on the right
   * with a top inset so their block starts at the banner bottom.
   */
  profileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginTop: -PROFILE_ROW_BANNER_OVERLAP,
    marginBottom: rhythm.sectionGap,
  },
  /** Column: avatar + optional follow FAB (visitor). */
  avatarStack: {
    alignItems: 'flex-start',
    overflow: 'visible',
    zIndex: 2,
  },
  avatarInner: { position: 'relative', overflow: 'visible' },
  avatarPressable: { alignSelf: 'flex-start' },
  cameraFab: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary.teal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.dark.bg,
    zIndex: 8,
  },
  /**
   * Visitor-only follow/unfollow FAB pinned to the bottom-center of the
   * avatar circle. Horizontally centered (instead of right-aligned like
   * the owner's camera FAB) because it's the single primary action on
   * another user's page — the position reads as "tap the profile to follow".
   */
  followFab: {
    position: 'absolute',
    bottom: -4,
    left: '50%',
    marginLeft: -15, // half of width so the fab is centered on the circle's baseline
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: colors.dark.bg,
    ...shadows.cta,
  },
  followFabIdle: {
    backgroundColor: colors.primary.teal,
  },
  followFabFollowing: {
    // Muted teal when already following — still tappable to unfollow.
    backgroundColor: 'rgba(20,184,166,0.55)',
  },
  /** Tags + intro — right-justified, top aligned to banner bottom (below handle). */
  infoCol: {
    flex: 1,
    minWidth: 0,
    marginTop: PROFILE_ROW_BANNER_OVERLAP + spacing.xs,
    alignItems: 'flex-end',
    zIndex: 1,
  },
  infoPillsRow: {
    alignSelf: 'stretch',
    justifyContent: 'flex-end',
    marginTop: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  displayName: {
    ...typography.screenTitle,
    fontSize: 22,
    lineHeight: 26,
    color: colors.dark.text,
    flexShrink: 1,
  },
  displayNameOnBanner: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  verifiedOnBanner: {
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  /** Handle sits right under the name — mirrors Instagram/TikTok stacking */
  handleInline: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary.teal,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  handleOnBanner: {
    color: 'rgba(255,255,255,0.9)',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  publicThemeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 5,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(6,14,26,0.35)',
  },
  publicThemeChipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
    color: 'rgba(255,255,255,0.78)',
  },
  visitorActions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.xs,
  },
  visitorPrimaryBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.button,
    minHeight: touchTarget.min,
  },
  visitorPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  visitorPrimaryBtnTextOutline: {
    color: colors.primary.teal,
  },
  followBtnPrimary: {
    backgroundColor: colors.primary.teal,
    ...shadows.cta,
  },
  followBtnOutline: {
    backgroundColor: colors.primary.teal + '10',
    borderWidth: 1.5,
    borderColor: colors.primary.teal + '55',
  },
  msgBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  msgBtnText: {
    color: colors.primary.teal,
  },
  visitorIconChip: {
    width: touchTarget.min,
    flexShrink: 0,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitorNotifyBtnActive: {
    borderColor: colors.primary.teal + '55',
    backgroundColor: colors.primary.teal + '12',
  },
  visitorActionBtnDisabled: {
    opacity: 0.5,
  },
  body: {},
});
