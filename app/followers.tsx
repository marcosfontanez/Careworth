import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openPulsePage } from '@/lib/navigation/pulsePageRoutes';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { TopSegmentTabs } from '@/components/ui/TopSegmentTabs';
import { StackScreenHeader } from '@/components/ui/StackScreenHeader';
import { LoadingState } from '@/components/ui/LoadingState';
import { ProfileNeonPills } from '@/components/mypage/ProfileNeonPills';
import { AvatarDisplay, pulseFrameFromUser } from '@/components/profile/AvatarBuilder';
import { colors, layout, spacing, typography, borderRadius } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { usesSemanticThemeRecipes, getSoftCardStyle } from '@/theme/appThemeSemantics';
import { PVPageBackground } from '@/components/pv/PVPageBackground';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { supabase } from '@/lib/supabase';
import { formatCount } from '@/utils/format';
import { MY_PULSE_MAX_IDENTITY_TAGS, MY_PULSE_TAGS_CHAR_BUDGET } from '@/constants';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { mapPulseAvatarFrameEmbed } from '@/lib/pulseAvatarFrameMap';
import type { PulseAvatarFrame } from '@/types';
import { getAvatarSubtitleRowListWindow } from '@/lib/feedVideoListWindow';

const FOLLOWERS_LIST_WINDOW = getAvatarSubtitleRowListWindow();

/** Matches My Pulse header trimming — keep list rows from overflowing. */
const NEON_PILL_MAX_LEN = 14;

interface FollowUser {
  id: string;
  display_name: string;
  avatar_url: string | null;
  banner_url: string | null;
  identity_tags: string[];
  is_verified: boolean;
  follower_count: number;
  pulseAvatarFrame: PulseAvatarFrame | null | undefined;
}

function trimTagsForRow(identityTags: string[] | null | undefined): string[] {
  const raw = (Array.isArray(identityTags) ? identityTags : [])
    .map((t) => String(t).trim())
    .filter(Boolean);
  const kept: string[] = [];
  let used = 0;
  for (const t of raw) {
    if (kept.length >= MY_PULSE_MAX_IDENTITY_TAGS) break;
    const trimmed =
      t.length > NEON_PILL_MAX_LEN ? `${t.slice(0, NEON_PILL_MAX_LEN - 1)}…` : t;
    if (used + trimmed.length > MY_PULSE_TAGS_CHAR_BUDGET) break;
    kept.push(trimmed);
    used += trimmed.length;
  }
  return kept;
}

function mapEmbedRow(r: Record<string, unknown>): FollowUser | null {
  const p = (r.follower ?? r.following) as Record<string, unknown> | undefined;
  if (!p || typeof p.id !== 'string') return null;
  const tagsRaw = p.identity_tags;
  const identity_tags = Array.isArray(tagsRaw)
    ? tagsRaw.map((x) => String(x))
    : [];
  let pulseRaw = p.pulse_avatar_frame as unknown;
  if (Array.isArray(pulseRaw)) pulseRaw = pulseRaw.length > 0 ? pulseRaw[0] : null;
  const pulseAvatarFrame =
    pulseRaw === undefined ? undefined : mapPulseAvatarFrameEmbed(pulseRaw) ?? null;

  return {
    id: p.id,
    display_name: String(p.display_name ?? 'Member'),
    avatar_url: typeof p.avatar_url === 'string' ? p.avatar_url : null,
    banner_url: typeof p.banner_url === 'string' ? p.banner_url : null,
    identity_tags,
    is_verified: Boolean(p.is_verified),
    follower_count:
      typeof p.follower_count === 'number'
        ? p.follower_count
        : Number(p.follower_count) || 0,
    pulseAvatarFrame,
  };
}

const FOLLOW_PROFILE_SELECT =
  'id, display_name, avatar_url, banner_url, identity_tags, is_verified, follower_count, selected_pulse_avatar_frame_id, pulse_avatar_frame:pulse_avatar_frames!profiles_selected_pulse_avatar_frame_id_fkey(id, slug, label, subtitle, prize_tier, rarity_tier, acquisition_tag, month_start, ring_color, glow_color, ring_caption)';

const TABS = [
  { key: 'followers', label: 'Followers' },
  { key: 'following', label: 'Following' },
];

function FollowListMedia({
  avatarUrl,
  bannerUrl,
  pulseAvatarFrame,
}: {
  avatarUrl: string | null;
  bannerUrl: string | null;
  pulseAvatarFrame: PulseAvatarFrame | null | undefined;
}) {
  const COL_W = 64;
  const BANNER_H = 38;
  const AVATAR_SZ = 46;
  const banner = bannerUrl?.trim();
  const avatar = avatarUrl?.trim();

  return (
    <View style={[styles.mediaCol, { width: COL_W }]}>
      <View style={[styles.bannerThumb, { height: BANNER_H }]}>
        {banner ? (
          <Image
            source={{ uri: banner }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={120}
            {...pulseImageListThumbProps}
          />
        ) : (
          <LinearGradient
            colors={[colors.dark.bg, `${colors.primary.teal}30`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>
      <View style={[styles.avatarOverlap, { marginTop: -(AVATAR_SZ / 2) }]}>
        <AvatarDisplay
          size={AVATAR_SZ}
          avatarUrl={avatar ?? undefined}
          prioritizeRemoteAvatar
          ringColor={colors.dark.border}
          pulseFrame={pulseFrameFromUser(pulseAvatarFrame ?? null)}
        />
      </View>
    </View>
  );
}

export default function FollowersScreen() {
  const { userId, tab: initialTab } = useLocalSearchParams<{ userId: string; tab?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(initialTab ?? 'followers');
  const [followers, setFollowers] = useState<FollowUser[]>([]);
  const [following, setFollowing] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [followersRes, followingRes] = await Promise.all([
        supabase
          .from('follows')
          .select(`follower:follower_id(${FOLLOW_PROFILE_SELECT})`)
          .eq('following_id', userId),
        supabase
          .from('follows')
          .select(`following:following_id(${FOLLOW_PROFILE_SELECT})`)
          .eq('follower_id', userId),
      ]);

      if (followersRes.error && __DEV__) {
        console.warn('[FollowersScreen] followers', followersRes.error.message);
      }
      if (followingRes.error && __DEV__) {
        console.warn('[FollowersScreen] following', followingRes.error.message);
      }

      setFollowers(
        (followersRes.data ?? [])
          .map((r) => mapEmbedRow(r as Record<string, unknown>))
          .filter((x): x is FollowUser => x != null),
      );
      setFollowing(
        (followingRes.data ?? [])
          .map((r) => mapEmbedRow(r as Record<string, unknown>))
          .filter((x): x is FollowUser => x != null),
      );
    } catch (e) {
      if (__DEV__) console.warn('[FollowersScreen]', e);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const data = tab === 'followers' ? followers : following;
  const headerTitle = tab === 'followers' ? 'Followers' : 'Following';
  const { currentTheme: theme } = useAppTheme();
  const recipeCard = usesSemanticThemeRecipes(theme.key);
  const rowDivider = recipeCard ? theme.semantics.sectionDivider : colors.dark.borderSubtle;

  return (
    <PVPageBackground themed style={{ flex: 1 }}>
      <View style={[styles.container, recipeCard ? { backgroundColor: 'transparent' } : null]}>
      <StackScreenHeader insetTop={insets.top} title={headerTitle} onPressLeft={() => router.back()} themed />

      <TopSegmentTabs tabs={TABS} activeKey={tab} onSelect={setTab} appearance={recipeCard ? 'onLight' : 'dark'} />

      {loading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="people-outline" size={48} color={recipeCard ? theme.textMuted : colors.dark.textMuted} />
          <Text style={[styles.emptyText, recipeCard ? { color: theme.textMuted } : null]}>
            {tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          initialNumToRender={FOLLOWERS_LIST_WINDOW.initialNumToRender}
          maxToRenderPerBatch={FOLLOWERS_LIST_WINDOW.maxToRenderPerBatch}
          windowSize={FOLLOWERS_LIST_WINDOW.windowSize}
          updateCellsBatchingPeriod={50}
          /**
           * Android-only: virtualizes off-screen rows by detaching them
           * from the native view hierarchy. Power users with thousands
           * of followers see noticeably smoother scroll. iOS already
           * handles this efficiently via UICollectionView, and enabling
           * it there can cause cells to flash blank on fast scroll.
           */
          removeClippedSubviews={false}
          renderItem={({ item }) => {
            const neonTags = trimTagsForRow(item.identity_tags);
            return (
              <AppThemedCardShell borderRadius={borderRadius.lg} style={{ marginHorizontal: layout.screenPadding, marginBottom: spacing.sm }}>
              <TouchableOpacity
                style={[
                  styles.row,
                  recipeCard ? getSoftCardStyle(theme) : null,
                  recipeCard ? { borderBottomWidth: 0, borderRadius: borderRadius.lg } : { borderBottomColor: rowDivider },
                ]}
                onPress={() => openPulsePage(router, item.id)}
                activeOpacity={0.7}
              >
                <FollowListMedia
                  avatarUrl={item.avatar_url}
                  bannerUrl={item.banner_url}
                  pulseAvatarFrame={item.pulseAvatarFrame}
                />
                <View style={styles.body}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.name, recipeCard ? { color: theme.text } : null]} numberOfLines={1}>
                      {item.display_name}
                    </Text>
                    {item.is_verified ? (
                      <Ionicons name="checkmark-circle" size={14} color={colors.primary.teal} />
                    ) : null}
                  </View>
                  {neonTags.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.pillsScroll}
                    >
                      <ProfileNeonPills tags={neonTags} style={styles.pillsInList} />
                    </ScrollView>
                  ) : null}
                  <Text style={[styles.followerMeta, recipeCard ? { color: theme.textMuted } : null]}>
                    {formatCount(item.follower_count)} followers
                  </Text>
                </View>
              </TouchableOpacity>
              </AppThemedCardShell>
            );
          }}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
    </PVPageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark.bg },
  list: { paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dark.border,
  },
  mediaCol: {
    alignItems: 'center',
  },
  bannerThumb: {
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.dark.cardAlt,
  },
  avatarOverlap: {
    alignItems: 'center',
    overflow: 'visible',
  },
  body: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: { ...typography.creatorName, color: colors.dark.text, flexShrink: 1 },
  pillsScroll: {
    flexGrow: 0,
    paddingRight: spacing.sm,
    marginTop: 2,
  },
  pillsInList: { marginTop: 4 },
  followerMeta: {
    ...typography.metadata,
    color: colors.dark.textMuted,
    marginTop: 6,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingTop: spacing['5xl'],
  },
  emptyText: { ...typography.body, color: colors.dark.textMuted },
});
