import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openPulsePage } from '@/lib/navigation/pulsePageRoutes';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useQueryClient } from '@tanstack/react-query';
import { colors, borderRadius, typography, spacing } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { PVPageBackground } from '@/components/pv/PVPageBackground';
import { isLightAppThemeKey } from '@/theme/appThemes';
import { getThemedButtonStyle, getThemedButtonTextColor } from '@/theme/appThemeSemantics';
import { formatCount } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useUserPosts, useUser } from '@/hooks/useQueries';
import { LoadingState } from '@/components/ui/LoadingState';
import { TopSegmentTabs } from '@/components/ui/TopSegmentTabs';
import { PulseHistorySheet } from '@/components/mypage/PulseHistorySheet';
import { PulseScorePill } from '@/components/mypage/PulseScorePill';
import type { Post } from '@/types';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { RecentMediaThumb } from '@/components/mypage/RecentMediaThumb';
import { FeedClipAttributionBadge } from '@/components/feed/FeedClipAttributionBadge';
import { avatarThumb } from '@/lib/storage';
import { usePulseScorePillModel } from '@/hooks/usePulseScorePillModel';
import { userKeys } from '@/lib/queryKeys';
import { getCreatorVideosGridListWindow } from '@/lib/feedVideoListWindow';
import {
  filterCreatorVideos,
  sortCreatorVideos,
  type CreatorVideoSort,
} from '@/lib/creatorVideosCatalog';

const CREATOR_VIDEOS_GRID_WINDOW = getCreatorVideosGridListWindow();

const { width: SCREEN_W } = Dimensions.get('window');
const PAD = 16;
const GAP = 10;
const COL_W = (SCREEN_W - PAD * 2 - GAP) / 2;
/** Row height: square-ish thumb (aspect 1 / 1.45) + row gap from list contentContainerStyle. */
const THUMB_H = COL_W * 1.45;
const ROW_H = THUMB_H + GAP;
const AVATAR_SIZE = 88;
const HIGHLIGHT_MS = 4200;

function CreatorVideoGridHighlight({
  active,
  accentColor = colors.primary.accentCyan,
}: {
  active: boolean;
  accentColor?: string;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (active) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.25, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    } else {
      pulse.value = withTiming(0, { duration: 180 });
    }
  }, [active, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + pulse.value * 0.45,
    transform: [{ scale: 1 + pulse.value * 0.025 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + pulse.value * 0.35,
  }));

  if (!active) return null;

  return (
    <>
      <Animated.View
        style={[styles.highlightGlow, glowStyle, { backgroundColor: `${accentColor}38`, shadowColor: accentColor }]}
        pointerEvents="none"
      />
      <Animated.View
        style={[styles.highlightRing, ringStyle, { borderColor: accentColor, shadowColor: accentColor }]}
        pointerEvents="none"
      />
    </>
  );
}

function openCreatorFeed(
  router: ReturnType<typeof useRouter>,
  creatorId: string,
  postId: string,
  sort: CreatorVideoSort,
) {
  router.push(
    `/creator-videos/feed?userId=${encodeURIComponent(creatorId)}&start=${encodeURIComponent(postId)}&sort=${sort}` as any,
  );
}

/**
 * Full grid of a creator’s videos (TikTok-style “swipe left from feed”).
 * Optional `fromPost` opens a prompt to scroll to the clip the viewer came from.
 */
export default function CreatorVideosGridScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user: authUser } = useAuth();
  const params = useLocalSearchParams<{ userId: string | string[]; fromPost?: string | string[] }>();
  const rawId = params.userId;
  const creatorId = (Array.isArray(rawId) ? rawId[0] : rawId)?.trim() ?? '';
  const rawFrom = params.fromPost;
  const fromPostId = (Array.isArray(rawFrom) ? rawFrom[0] : rawFrom)?.trim() ?? '';

  const [refreshing, setRefreshing] = useState(false);
  const [sort, setSort] = useState<CreatorVideoSort>('newest');
  const [pulseHistoryOpen, setPulseHistoryOpen] = useState(false);
  const listRef = useRef<FlatList<Post>>(null);
  const listHeaderHeightRef = useRef(0);
  /** Measured grid row stride (cell height + vertical gap) — defaults to math estimate. */
  const rowHeightRef = useRef(ROW_H);
  const [highlightPostId, setHighlightPostId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Shared by banner so dismissing hides the jump offer for this session. */
  const [jumpOfferDismissed, setJumpOfferDismissed] = useState(false);

  const isOwner = !!authUser?.id && creatorId === authUser.id;
  const { data: profile, isLoading: profileLoading } = useUser(creatorId);

  const { data: posts, isLoading: postsLoading } = useUserPosts(creatorId);

  const privateBlocked = !isOwner && profile?.privacyMode === 'private';
  /** Only block public surfaces until we know we're not looking at a cached-empty first paint — not for every background refetch. */
  const privacyGateLoading = !isOwner && profile === undefined && profileLoading;

  useFocusEffect(
    useCallback(() => {
      if (!creatorId.trim()) return;
      void queryClient.invalidateQueries({ queryKey: userKeys.detail(creatorId) });
      void queryClient.invalidateQueries({
        predicate: (q) =>
          Array.isArray(q.queryKey) && q.queryKey[0] === 'userPosts' && q.queryKey[1] === creatorId,
      });
      void queryClient.invalidateQueries({ queryKey: ['pulseScoreCurrent', creatorId] });
    }, [creatorId, queryClient]),
  );

  const { overall, tier } = usePulseScorePillModel(
    creatorId || null,
    profile?.pulseScoreCurrent,
    profile?.pulseTier,
  );

  const openPulseHistory = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    setPulseHistoryOpen(true);
  }, []);

  const videos = useMemo(
    () => filterCreatorVideos(posts, isOwner, profile),
    [posts, isOwner, profile],
  );

  const sortedVideos = useMemo(() => sortCreatorVideos(videos, sort), [videos, sort]);

  const fromPostIdx = useMemo(() => {
    if (!fromPostId) return -1;
    return sortedVideos.findIndex((p) => p.id === fromPostId);
  }, [sortedVideos, fromPostId]);

  useEffect(() => {
    setJumpOfferDismissed(false);
    setHighlightPostId(null);
  }, [fromPostId, creatorId]);

  useEffect(
    () => () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const headerTitle = 'Videos';

  const { currentTheme: theme } = useAppTheme();
  const lightTabs = isLightAppThemeKey(theme.key);
  const ui = useMemo(
    () => ({
      container: { backgroundColor: theme.background },
      header: {
        borderBottomColor: theme.border,
        backgroundColor: theme.semantics.headerBackground,
      },
      headerTitle: { color: theme.text },
      hero: { borderBottomColor: theme.divider },
      avatar: { backgroundColor: theme.semantics.cardMutedBackground },
      avatarRing: { borderColor: `${theme.primary}73` },
      displayName: { color: theme.text },
      blurb: { color: theme.textMuted },
      empty: { color: theme.textMuted },
      thumb: { backgroundColor: theme.semantics.cardMutedBackground },
      thumbHighlighted: { borderColor: theme.primary },
      fromPostBanner: {
        backgroundColor: theme.semantics.cardMutedBackground,
        borderColor: `${theme.primary}59`,
      },
      fromPostBannerText: { color: theme.text },
      fromPostBannerGhost: { borderColor: theme.border },
      fromPostBannerGhostText: { color: theme.textMuted },
      fromPostBannerPrimary: getThemedButtonStyle(theme, 'primary'),
      fromPostBannerPrimaryText: { color: getThemedButtonTextColor(theme, 'primary') },
      highlightGlow: {
        backgroundColor: `${theme.primary}38`,
        shadowColor: theme.primary,
      },
      highlightRing: {
        borderColor: theme.primary,
        shadowColor: theme.primary,
      },
    }),
    [theme],
  );

  /**
   * Virtualized FlatList only mounts ~20 cells initially — `scrollToIndex(41)` throws
   * before `onScrollToIndexFailed` runs. Offset scroll works for any index.
   */
  const scrollGridToPostIndex = useCallback((index: number) => {
    if (index < 0 || index >= sortedVideos.length) return;

    const headerH = listHeaderHeightRef.current;
    const row = Math.floor(index / 2);
    const rowHeight = rowHeightRef.current;
    const offset = Math.max(0, headerH + row * rowHeight - 72);

    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset, animated: true });
    });
  }, [sortedVideos.length]);

  const focusGridOnFromPost = useCallback(() => {
    if (fromPostIdx < 0) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scrollGridToPostIndex(fromPostIdx);
    setHighlightPostId(fromPostId);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightPostId(null), HIGHLIGHT_MS);
  }, [fromPostId, fromPostIdx, scrollGridToPostIndex]);

  const showFromPostJumpBanner =
    Boolean(fromPostId) &&
    fromPostIdx >= 0 &&
    !jumpOfferDismissed &&
    !postsLoading &&
    !privacyGateLoading &&
    !privateBlocked;

  useEffect(() => {
    if (!showFromPostJumpBanner) {
      listHeaderHeightRef.current = 0;
    }
  }, [showFromPostJumpBanner]);

  const onPullRefresh = useCallback(async () => {
    if (!creatorId) return;
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['userPosts', creatorId] });
      await queryClient.invalidateQueries({ queryKey: userKeys.detail(creatorId) });
    } finally {
      setRefreshing(false);
    }
  }, [creatorId, queryClient]);

  if (!creatorId) {
    return (
      <PVPageBackground themed style={styles.fill}>
        <View style={[styles.container, styles.centered, ui.container]}>
          <Text style={[styles.muted, { color: theme.textMuted }]}>Could not load videos.</Text>
        </View>
      </PVPageBackground>
    );
  }

  return (
    <PVPageBackground themed style={styles.fill}>
    <View style={[styles.container, ui.container, { paddingTop: insets.top }]}>
      <View style={[styles.header, ui.header]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, ui.headerTitle]} numberOfLines={1}>
          {headerTitle}
        </Text>
        <View style={{ width: 34 }} />
      </View>

      {privateBlocked ? (
        <Text style={[styles.blurb, ui.blurb]}>
          This account has a private profile — videos are hidden.
        </Text>
      ) : null}

      {!privateBlocked && creatorId ? (
        <View style={[styles.hero, ui.hero]}>
          {profileLoading && profile === undefined ? (
            <View style={styles.heroLoading}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : (
            <>
              <TouchableOpacity
                onPress={() => openPulsePage(router, creatorId)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Open ${profile?.displayName?.trim() ?? 'profile'} on My Pulse`}
                style={styles.avatarWrap}
              >
                <View style={styles.avatarInner}>
                  <Image
                    source={{ uri: avatarThumb(profile?.avatarUrl, AVATAR_SIZE) }}
                    style={[styles.avatar, ui.avatar]}
                    contentFit="cover"
                    transition={120}
                    {...pulseImageListThumbProps}
                  />
                  <View style={[styles.avatarRing, ui.avatarRing]} pointerEvents="none" />
                </View>
              </TouchableOpacity>
              <Text style={[styles.displayName, ui.displayName]} numberOfLines={1}>
                {profile?.displayName?.trim() ||
                  (profile?.username ? `@${profile.username}` : 'Creator')}
              </Text>
              <View style={styles.pulsePillWrap}>
                <PulseScorePill
                  value={String(overall)}
                  tierLabel={tier.label}
                  tierAccent={tier.accent}
                  tierGlow={tier.glow}
                  onPress={openPulseHistory}
                />
              </View>
              <View style={styles.sortRow}>
                <TopSegmentTabs
                  appearance={lightTabs ? 'onLight' : 'dark'}
                  tabs={[
                    { key: 'newest', label: 'Newest' },
                    { key: 'popular', label: 'Most popular' },
                  ]}
                  activeKey={sort}
                  onSelect={(k) => setSort(k as CreatorVideoSort)}
                />
              </View>
            </>
          )}
        </View>
      ) : null}

      {postsLoading || privacyGateLoading ? (
        <LoadingState />
      ) : videos.length === 0 ? (
        <Text style={[styles.empty, ui.empty]}>
          {privateBlocked ? 'This profile is private.' : 'No videos on this profile yet.'}
        </Text>
      ) : (
        <FlatList
          ref={listRef}
          data={sortedVideos}
          extraData={highlightPostId}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: GAP, paddingHorizontal: PAD }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24, gap: GAP }}
          ListHeaderComponent={
            showFromPostJumpBanner ? (
              <View
                style={[styles.fromPostBanner, ui.fromPostBanner]}
                onLayout={(e) => {
                  listHeaderHeightRef.current = e.nativeEvent.layout.height + GAP;
                }}
              >
                <Text style={[styles.fromPostBannerText, ui.fromPostBannerText]}>
                  Open a scrollable feed starting from the video you were watching
                </Text>
                <View style={styles.fromPostBannerActions}>
                  <TouchableOpacity
                    style={[styles.fromPostBannerGhost, ui.fromPostBannerGhost]}
                    onPress={() => setJumpOfferDismissed(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss locate video banner"
                  >
                    <Text style={[styles.fromPostBannerGhostText, ui.fromPostBannerGhostText]}>Not now</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.fromPostBannerPrimary, ui.fromPostBannerPrimary]}
                    onPress={() => {
                      focusGridOnFromPost();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Scroll to the video you were watching"
                  >
                    <Text style={[styles.fromPostBannerPrimaryText, ui.fromPostBannerPrimaryText]}>Watch</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null
          }
          removeClippedSubviews={false}
          initialNumToRender={CREATOR_VIDEOS_GRID_WINDOW.initialNumToRender}
          maxToRenderPerBatch={CREATOR_VIDEOS_GRID_WINDOW.maxToRenderPerBatch}
          windowSize={CREATOR_VIDEOS_GRID_WINDOW.windowSize}
          updateCellsBatchingPeriod={50}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onPullRefresh} tintColor={theme.primary} />
          }
          renderItem={({ item: p }) => {
            const highlighted = p.id === highlightPostId;
            return (
            <View
              style={styles.cell}
              onLayout={(e) => {
                const h = e.nativeEvent.layout.height;
                if (h > 4) rowHeightRef.current = h + GAP;
              }}
            >
              <TouchableOpacity
                style={[styles.thumbTouch, highlighted && styles.thumbTouchHighlighted, highlighted && ui.thumbHighlighted]}
                onPress={() => openCreatorFeed(router, creatorId, p.id, sort)}
                activeOpacity={0.85}
              >
                <RecentMediaThumb
                  post={p}
                  style={[styles.thumb, ui.thumb]}
                  preferStaticAndroidVideoTile={Platform.OS === 'android'}
                />
                <CreatorVideoGridHighlight active={highlighted} accentColor={theme.primary} />
                <FeedClipAttributionBadge post={p} />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.9)']}
                  style={styles.thumbGrad}
                />
                <View style={styles.playCenter}>
                  <Ionicons name="play" size={22} color="#FFF" />
                </View>
                <View style={styles.thumbCaption}>
                  <Text style={styles.thumbTitle} numberOfLines={2}>
                    {p.caption?.trim() || 'Video'}
                  </Text>
                  <View style={styles.thumbMeta}>
                    <Ionicons name="play-outline" size={12} color="rgba(255,255,255,0.9)" />
                    <Text style={styles.thumbViews}>{formatCount(p.viewCount)}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
            );
          }}
        />
      )}
      <PulseHistorySheet
        visible={pulseHistoryOpen}
        userId={creatorId}
        displayName={profile?.displayName}
        isOwner={isOwner}
        onClose={() => setPulseHistoryOpen(false)}
      />
    </View>
    </PVPageBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  container: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  muted: { color: colors.dark.textMuted },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark.border,
  },
  headerTitle: {
    ...typography.screenTitle,
    fontSize: 17,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    paddingHorizontal: PAD,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dark.border,
  },
  heroLoading: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    marginBottom: 10,
  },
  avatarInner: {
    position: 'relative',
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.dark.cardAlt,
  },
  avatarRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 2,
    borderColor: 'rgba(20,184,166,0.45)',
  },
  displayName: {
    ...typography.screenTitle,
    fontSize: 18,
    textAlign: 'center',
    maxWidth: '92%',
    marginBottom: 10,
  },
  pulsePillWrap: {
    alignItems: 'center',
    marginBottom: 6,
  },
  sortRow: {
    alignSelf: 'stretch',
  },
  blurb: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.dark.textMuted,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  empty: { fontSize: 14, color: colors.dark.textMuted, paddingHorizontal: 16, marginTop: 12 },
  cell: { width: COL_W, position: 'relative' },
  thumbTouch: { borderRadius: borderRadius.xl, overflow: 'hidden', position: 'relative' },
  thumbTouchHighlighted: {
    borderWidth: 2,
    borderColor: colors.primary.accentCyan,
  },
  highlightGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius.xl,
    backgroundColor: 'rgba(34, 211, 238, 0.22)',
    shadowColor: colors.primary.accentCyan,
    shadowOpacity: 0.9,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  highlightRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius.xl,
    borderWidth: 2.5,
    borderColor: colors.primary.accentCyan,
    shadowColor: '#22D3EE',
    shadowOpacity: 0.95,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  thumb: {
    width: '100%',
    aspectRatio: 1 / 1.45,
    backgroundColor: colors.dark.cardAlt,
  },
  thumbGrad: { ...StyleSheet.absoluteFillObject },
  playCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbCaption: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
  },
  thumbTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
    lineHeight: 15,
    marginBottom: 4,
  },
  thumbMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  thumbViews: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  fromPostBanner: {
    marginHorizontal: PAD,
    marginBottom: GAP,
    padding: 14,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(20,184,166,0.35)',
  },
  fromPostBannerText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark.text,
    marginBottom: 12,
    lineHeight: 19,
  },
  fromPostBannerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  fromPostBannerGhost: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  fromPostBannerGhostText: { fontSize: 13, fontWeight: '700', color: colors.dark.textMuted },
  fromPostBannerPrimary: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary.teal,
  },
  fromPostBannerPrimaryText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
});
