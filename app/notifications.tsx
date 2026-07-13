import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  SectionList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NotificationRow } from '@/components/cards/NotificationRow';
import { FilterChips } from '@/components/ui/FilterChips';
import { LoadingState } from '@/components/ui/LoadingState';
import { EmptyState } from '@/components/ui/EmptyState';
import { StackScreenHeader } from '@/components/ui/StackScreenHeader';
import { useNotifications } from '@/hooks/useQueries';
import { useAuth } from '@/contexts/AuthContext';
import { useMessengerInbox } from '@/hooks/useMessengerInbox';
import { MessengerInboxPanel } from '@/components/messenger/MessengerInboxPanel';
import { notificationService } from '@/services';
import { queryClient } from '@/lib/queryClient';
import { commentKeys, postKeys } from '@/lib/queryKeys';
import { pushPostViewer } from '@/lib/postViewerRoute';
import { openPulsePage, openUserPulsePage, openMyPulse } from '@/lib/navigation/pulsePageRoutes';
import { notificationActorHasProfile } from '@/lib/notificationPrivacy';
import { navigateToCircleRoom, navigateToCircleThread } from '@/lib/communityCache';
import { liveNotificationStreamId } from '@/lib/liveNotificationRouting';
import { liveStreamHref } from '@/lib/navigation/liveRoutes';
import { getNotificationSectionListWindow } from '@/lib/feedVideoListWindow';
import { colors, typography, spacing, borderRadius } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { usesSemanticThemeRecipes } from '@/theme/appThemeSemantics';
import { PVPageBackground } from '@/components/pv/PVPageBackground';
import type { NotificationItem } from '@/types';

const NOTIFICATION_SECTION_WINDOW = getNotificationSectionListWindow();

/** Legacy circle thread rows (pre-118) used type `reply` + this exact message. */
const LEGACY_CIRCLE_THREAD_REPLY_MESSAGE = 'New reply in your circle thread';

function isCircleThreadNotification(n: NotificationItem): boolean {
  return (
    n.type === 'circle_thread_reply' ||
    (n.type === 'reply' && n.message === LEGACY_CIRCLE_THREAD_REPLY_MESSAGE)
  );
}

function groupByTime(items: any[]) {
  const now = Date.now();
  const hourMs = 3600_000;
  const dayMs = 86400_000;
  const groups: { title: string; data: any[] }[] = [];
  const buckets = { New: [] as any[], Today: [] as any[], 'This Week': [] as any[], Earlier: [] as any[] };

  for (const n of items) {
    const age = now - new Date(n.createdAt).getTime();
    if (age < hourMs) buckets.New.push(n);
    else if (age < dayMs) buckets.Today.push(n);
    else if (age < dayMs * 7) buckets['This Week'].push(n);
    else buckets.Earlier.push(n);
  }

  for (const [title, data] of Object.entries(buckets)) {
    if (data.length > 0) groups.push({ title, data });
  }
  return groups;
}

const FILTERS = ['All', 'Activity', 'Communities', 'Messenger'];

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user: authUser } = useAuth();
  const { data: notifications, isLoading, refetch } = useNotifications();
  const {
    conversations: inboxConversations,
    loading: inboxLoading,
    refreshing: inboxRefreshing,
    refresh: inboxRefresh,
    presenceOnline,
    removeConversationLocal,
  } = useMessengerInbox(authUser?.id);
  const [filter, setFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const items = notifications ?? [];

  const filtered = useMemo(() => {
    if (filter === 'Activity') {
      return items.filter((n) =>
        [
          'like',
          'save',
          'share',
          'comment',
          'reply',
          'circle_thread_reply',
          'mention',
          'new_follower',
          'badge_earned',
          'tier_up',
          'circle_new_post',
          'circle_post_digest',
          'creator_new_post',
        ].includes(n.type),
      );
    }
    if (filter === 'Communities') {
      return items.filter(
        (n) =>
          n.type === 'community_invite' ||
          Boolean(n.communityId) ||
          Boolean(n.communityId) ||
          isCircleThreadNotification(n),
      );
    }
    return items;
  }, [items, filter]);

  const sections = useMemo(() => groupByTime(filtered), [filtered]);
  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);
  const messageUnreadTotal = useMemo(
    () => inboxConversations.reduce((acc, c) => acc + c.unreadCount, 0),
    [inboxConversations],
  );

  const handleNotificationPress = useCallback(async (notification: NotificationItem) => {
    if (!notification.read) {
      await notificationService.markAsRead(notification.id);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }

    if (notification.targetId) {
      const liveStreamId = liveNotificationStreamId(notification);
      if (liveStreamId) {
        router.push(liveStreamHref(liveStreamId));
        return;
      }

      if (notification.type === 'comment' || notification.type === 'reply' || notification.type === 'circle_thread_reply') {
        if (notification.targetId?.startsWith('profile_update:')) {
          openMyPulse(router);
        } else if (isCircleThreadNotification(notification)) {
          const { circleThreadsDb } = await import('@/services/supabase');
          const thread = await circleThreadsDb.getById(notification.targetId);
          if (thread?.circleSlug) {
            void navigateToCircleThread(
              router,
              queryClient,
              thread.circleSlug,
              thread.id,
              authUser?.id ?? null,
              'notifications:threadReply',
            );
          } else {
            router.push('/(tabs)/circles');
          }
        } else {
          /**
           * Comment notifications often arrive faster than the cached
           * thread can stale-time out. Invalidate the comments + post
           * caches before navigating so the screen we're about to mount
           * always shows the freshly-arrived comment instead of a
           * previously-cached "no comments yet" snapshot.
           */
          queryClient.invalidateQueries({ queryKey: commentKeys.byPostPrefix(notification.targetId) });
          queryClient.invalidateQueries({ queryKey: postKeys.byId(notification.targetId) });
          await pushPostViewer(router, notification.targetId, {
            viewerId: authUser?.id ?? null,
            focusComments: true,
          });
        }
      } else if (
        notification.type === 'like' ||
        notification.type === 'save' ||
        notification.type === 'share'
      ) {
        await pushPostViewer(router, notification.targetId, {
          viewerId: authUser?.id ?? null,
        });
      } else if (notification.type === 'new_follower') {
        openPulsePage(router, notification.targetId);
      } else if (notification.type === 'mention') {
        // Migration 049 encodes target as `{content_type}:{id}` so we can
        // route each mention to the exact surface it came from.
        const raw = notification.targetId;
        const colon = raw.indexOf(':');
        const kind = colon >= 0 ? raw.slice(0, colon) : '';
        const id = colon >= 0 ? raw.slice(colon + 1) : raw;

        if (kind === 'post' || kind === 'post_comment') {
          await pushPostViewer(router, id, { viewerId: authUser?.id ?? null });
        } else if (kind === 'profile_update_comment') {
          router.push(`/my-pulse/${id}` as any);
        } else if (kind === 'profile_update') {
          openMyPulse(router);
        } else if (kind === 'circle_thread' || kind === 'circle_reply') {
          // Community-scoped thread route needs the slug. getById's THREAD_SELECT
          // already joins the community record, so we can read it off the row.
          const { circleThreadsDb } = await import('@/services/supabase');
          const thread = await circleThreadsDb.getById(id);
          if (thread?.circleSlug) {
            void navigateToCircleThread(
              router,
              queryClient,
              thread.circleSlug,
              thread.id,
              authUser?.id ?? null,
              'notifications:threadReply',
            );
          } else {
            router.push('/(tabs)/circles');
          }
        } else {
          // Legacy / unknown payload — fall back to the author's profile.
          openPulsePage(router, notification.actor?.id);
        }
      } else if (notification.type === 'community_invite') {
        const { communityService } = await import('@/services');
        const community = await communityService.getById(notification.targetId);
        if (community?.slug) {
          void navigateToCircleRoom(router, queryClient, community, authUser?.id ?? null, {
            source: 'notifications:communityInvite',
          });
        }
      } else if (notification.type === 'circle_new_post' && notification.targetId) {
        let circleSlug: string | undefined;
        if (notification.communityId) {
          const { communityService } = await import('@/services');
          const c = await communityService.getById(notification.communityId);
          if (c?.slug) circleSlug = c.slug;
        }
        await pushPostViewer(router, notification.targetId, {
          viewerId: authUser?.id ?? null,
          circle: circleSlug,
        });
      } else if (notification.type === 'circle_post_digest') {
        const communityId = notification.communityId ?? notification.targetId;
        if (communityId) {
          const { communityService } = await import('@/services');
          const c = await communityService.getById(communityId);
          if (c?.slug) {
            void navigateToCircleRoom(router, queryClient, c, authUser?.id ?? null, {
              source: 'notifications:circleDigest',
            });
            return;
          }
        }
        router.push('/(tabs)/circles');
      } else if (notification.type === 'creator_new_post' && notification.targetId) {
        await pushPostViewer(router, notification.targetId, {
          viewerId: authUser?.id ?? null,
        });
      } else if (notification.type === 'tier_up') {
        // Tier promotions send the recipient to their own profile so the
        // history sheet (tap the pill) is one tap away. We include:
        //   - `openPulseHistory=1` → MyPageContent auto-opens the sheet.
        //   - `tierUp=1`          → the sheet renders the "Share my
        //                            tier" card at the top (growth loop).
        openUserPulsePage(router, notification.targetId, {
          openPulseHistory: true,
          tierUp: true,
        });
      } else if (notification.type === 'diamonds_earned') {
        router.push('/pulse-shop' as any);
      } else if (notification.type === 'gift_sent' && notification.targetId) {
        openPulsePage(router, notification.targetId);
      }
    }
  }, [router, queryClient, authUser?.id]);

  const handleMarkAllRead = useCallback(async () => {
    await notificationService.markAllAsRead();
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }, []);

  if (filter !== 'Messenger' && isLoading) return <LoadingState />;

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);
  const msgBadgeLabel = messageUnreadTotal > 99 ? '99+' : String(messageUnreadTotal);
  const { currentTheme: theme } = useAppTheme();
  const recipeThemed = usesSemanticThemeRecipes(theme.key);

  return (
    <PVPageBackground themed style={{ flex: 1 }}>
    <View style={[styles.container, recipeThemed ? { backgroundColor: 'transparent' } : null]}>
      <StackScreenHeader
        insetTop={insets.top}
        title="Notifications"
        themed
        onPressLeft={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/feed'))}
        titleAccessory={
          filter === 'Messenger' ? (
            messageUnreadTotal > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{msgBadgeLabel}</Text>
              </View>
            ) : undefined
          ) : unreadCount > 0 ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{badgeLabel}</Text>
            </View>
          ) : undefined
        }
        right={
          filter === 'Messenger' ? undefined : unreadCount > 0 ? (
            <TouchableOpacity onPress={handleMarkAllRead} activeOpacity={0.7} hitSlop={12}>
              <Text style={[styles.markAllText, recipeThemed ? { color: theme.primary } : null]}>Mark all read</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      <View style={[styles.filterWrap, recipeThemed ? { borderBottomColor: theme.semantics.sectionDivider } : { borderBottomColor: colors.dark.border }]}>
        <FilterChips options={FILTERS} selected={filter} onSelect={setFilter} themed />
      </View>

      {filter === 'Messenger' ? (
        authUser ? (
          <View style={styles.messengerPane}>
            <MessengerInboxPanel
              conversations={inboxConversations}
              loading={inboxLoading}
              refreshing={inboxRefreshing}
              onRefresh={inboxRefresh}
              presenceOnline={presenceOnline}
              onRemoved={removeConversationLocal}
            />
          </View>
        ) : (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="chatbubbles-outline"
              title="Sign in to view messages"
              subtitle="Your conversations will appear here."
            />
          </View>
        )
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          initialNumToRender={NOTIFICATION_SECTION_WINDOW.initialNumToRender}
          maxToRenderPerBatch={NOTIFICATION_SECTION_WINDOW.maxToRenderPerBatch}
          windowSize={NOTIFICATION_SECTION_WINDOW.windowSize}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews={false}
          renderSectionHeader={({ section: { title } }) => (
            <View style={[styles.sectionHeader, recipeThemed ? { backgroundColor: 'transparent' } : null]}>
              <Text style={[styles.sectionTitle, recipeThemed ? { color: theme.textMuted } : null]}>{title}</Text>
              {title === 'New' && <View style={styles.newDot} />}
            </View>
          )}
          renderItem={({ item }) => (
            <NotificationRow
              notification={item}
              themed
              onPress={() => handleNotificationPress(item)}
              onAvatarPress={
                notificationActorHasProfile(item)
                  ? () => openPulsePage(router, item.actor.id)
                  : undefined
              }
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary.teal}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <EmptyState
                icon="notifications-off-outline"
                title="No notifications yet"
                subtitle="You'll see likes, comments, and community activity here."
              />
            </View>
          }
        />
      )}
    </View>
    </PVPageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark.bg },
  unreadBadge: {
    backgroundColor: colors.status.error,
    borderRadius: 10,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  unreadBadgeText: { ...typography.caption, fontWeight: '800', color: colors.dark.text },
  markAllText: { ...typography.sectionLabel, fontWeight: '700', color: colors.primary.teal },
  filterWrap: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  messengerPane: { flex: 1 },
  list: { paddingBottom: 100 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.dark.bg,
  },
  sectionTitle: {
    ...typography.sectionLabel,
    fontWeight: '800',
    color: colors.dark.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  newDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.status.unread },
  emptyWrap: { paddingTop: spacing['4xl'] + spacing.lg, minHeight: 320 },
});
