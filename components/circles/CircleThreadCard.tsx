import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { BorderedAvatar } from '@/components/borders/BorderedAvatar';
import { colors, borderRadius, rhythm } from '@/theme';
import { formatCount, timeAgo } from '@/utils/format';
import type { CircleThread, CreatorSummary } from '@/types';
import { ShareToMyPulseButton } from './ShareToMyPulseButton';
import { isAnonymousConfessionCircle, anonymousDisplayName } from '@/lib/anonymousCircle';
import { buildNeonPillTags } from '@/lib/buildNeonPillTags';
import { pulseImageCircleWallProps } from '@/lib/pulseImage';

import { flairLabelForThread } from '@/lib/circleFlairs';
import { getCircleCardFillStyle } from '@/lib/circles/circleThemedCard';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';

type Props = {
  thread: CircleThread;
  circleName: string;
  accent: string;
  /** When set, avatar opens this (e.g. creator Pulse page) without opening the thread. */
  onProfile?: () => void;
  onPress: () => void;
  showShareToMyPulse?: boolean;
  /** When true, hides real name/photo and blocks Share to My Pulse. */
  isAnonymousRoom?: boolean;
  /** Reply count grew since user last opened thread (local). */
  hasNewActivity?: boolean;
  onReport?: () => void;
};

export function CircleThreadCard({
  thread,
  circleName,
  accent,
  onPress,
  onProfile,
  showShareToMyPulse = true,
  isAnonymousRoom: isAnonymousRoomProp,
  hasNewActivity,
  onReport,
}: Props) {
  const { currentTheme: theme } = useAppTheme();
  const isAnonymousRoom = isAnonymousRoomProp ?? isAnonymousConfessionCircle(thread.circleSlug);

  const author: CreatorSummary = useMemo(
    () =>
      thread.author ?? {
        id: thread.authorId,
        displayName: 'Member',
        avatarUrl: '',
        role: '',
        specialty: '',
        city: '',
        state: '',
        isVerified: false,
      },
    [thread.author, thread.authorId],
  );

  // Anonymous rooms NEVER expose the real name — render a stable per-thread
  // pseudonym derived only from ids (not reversible to a handle).
  const displayName = isAnonymousRoom
    ? anonymousDisplayName(thread.authorId, thread.id)
    : author.displayName;

  const showShare = showShareToMyPulse && !isAnonymousRoom;

  const cardShadow =
    Platform.OS === 'ios'
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.14,
          shadowRadius: 10,
        }
      : { elevation: 3 };

  const cardShell = useMemo(() => getCircleCardFillStyle(theme), [theme]);
  const themed = useMemo(
    () => ({
      name: { color: theme.text },
      subtle: { color: theme.textMuted },
      time: { color: theme.textMuted },
      kindShort: { color: theme.textMuted },
      sep: { color: theme.textMuted },
      title: { color: theme.text },
      body: { color: theme.textMuted },
      statText: { color: theme.textMuted },
      footer: { borderTopColor: theme.divider },
      thumb: { backgroundColor: theme.cardAlt },
      stripe: { backgroundColor: theme.chipBackground },
    }),
    [theme],
  );

  return (
    <AppThemedCardShell
      borderRadius={rhythm.cardRadius}
      style={[
        styles.wrapOuter,
        hasNewActivity ? { borderLeftWidth: 3, borderLeftColor: accent } : null,
      ]}
    >
      <View style={[styles.wrap, cardShell, cardShadow]}>
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
        <View style={[styles.accentHair, { backgroundColor: accent }]} />

        <View style={[styles.discussionStripe, themed.stripe]}>
          <Ionicons name="chatbubbles-outline" size={12} color={accent} />
          <Text style={[styles.discussionStripeText, { color: accent }]}>Discussion</Text>
        </View>

        <View style={styles.top}>
          {isAnonymousRoom ? (
            <View style={[styles.avatar, styles.anonAvatar, { borderColor: accent + '99' }]}>
              <Text style={styles.anonGlyph}>?</Text>
            </View>
          ) : onProfile ? (
            <BorderedAvatar
              size={34}
              avatarUrl={author.avatarUrl}
              ringColor={theme.border}
              pulseAvatarFrame={author.pulseAvatarFrame}
              ownerDisplayName={displayName}
              userId={author.id}
              priority="circle-list"
              onPress={onProfile}
            />
          ) : (
            <BorderedAvatar
              size={34}
              avatarUrl={author.avatarUrl}
              ringColor={theme.border}
              pulseAvatarFrame={author.pulseAvatarFrame}
              ownerDisplayName={displayName}
              userId={author.id}
              priority="circle-list"
              disableLongPressInfo={isAnonymousRoom}
            />
          )}
          <View style={styles.topMid}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, themed.name]} numberOfLines={1}>
                {displayName}
              </Text>
              {!isAnonymousRoom && author.isVerified ? (
                <Ionicons name="checkmark-circle" size={14} color={colors.primary.teal} />
              ) : null}
            </View>
            <Text style={[styles.subtle, themed.subtle]} numberOfLines={1}>
              {isAnonymousRoom
                ? 'Anonymous'
                : buildNeonPillTags(author).join(' · ') || '\u00a0'}
            </Text>
          </View>
          <Text style={[styles.time, themed.time]}>{timeAgo(thread.createdAt)}</Text>
        </View>

        <Text style={styles.circleLine} numberOfLines={1}>
          <Text style={[styles.circleName, { color: accent }]}>{circleName}</Text>
          <Text style={[styles.sep, themed.sep]}> · </Text>
          <Text style={[styles.kindShort, themed.kindShort]}>{flairLabelForThread(thread)}</Text>
        </Text>

        <Text style={[styles.title, themed.title]} numberOfLines={2}>
          {thread.title}
        </Text>
        <Text style={[styles.body, themed.body]} numberOfLines={2}>
          {thread.body}
        </Text>

        {thread.mediaThumbUrl ? (
          <Image
            recyclingKey={`${thread.id}:${thread.mediaThumbUrl}`}
            source={{ uri: thread.mediaThumbUrl }}
            style={[styles.thumb, themed.thumb]}
            contentFit="cover"
            {...pulseImageCircleWallProps}
          />
        ) : null}

        <View style={[styles.footer, themed.footer]}>
          <View style={styles.stats}>
            {(thread.reactionCount ?? 0) > 0 ? (
              <View style={styles.stat}>
                <Ionicons name="heart-outline" size={15} color={theme.textMuted} />
                <Text style={[styles.statText, themed.statText]}>{formatCount(thread.reactionCount)}</Text>
              </View>
            ) : null}
            <View style={styles.stat}>
              <Ionicons name="chatbubble-ellipses-outline" size={15} color={theme.textMuted} />
              <Text style={[styles.statText, themed.statText]}>{formatCount(thread.replyCount)}</Text>
            </View>
          </View>
          {showShare ? (
            <ShareToMyPulseButton layout="compact" circleSlug={thread.circleSlug} thread={thread} />
          ) : null}
          {onReport ? (
            <TouchableOpacity onPress={onReport} hitSlop={8}>
              <Ionicons name="flag-outline" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </TouchableOpacity>
    </View>
    </AppThemedCardShell>
  );
}

const styles = StyleSheet.create({
  wrapOuter: {
    marginHorizontal: rhythm.circleRoomHorizontalInset,
    marginTop: rhythm.cardGap,
  },
  wrap: {
    borderRadius: rhythm.cardRadius,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: rhythm.cardMinHeightLarge,
  },
  card: { paddingHorizontal: rhythm.cardPaddingMedium, paddingTop: rhythm.cardPaddingSmall, paddingBottom: rhythm.cardPaddingMedium },
  discussionStripe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  discussionStripeText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.6, textTransform: 'uppercase' },
  accentHair: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.55,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.dark.cardAlt },
  anonAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  anonGlyph: { fontSize: 15, fontWeight: '900', color: colors.dark.textSecondary },
  topMid: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontSize: 14, fontWeight: '800', color: colors.dark.text, flex: 1 },
  subtle: { fontSize: 11, fontWeight: '600', color: colors.dark.textMuted, marginTop: 2 },
  time: { fontSize: 11, fontWeight: '600', color: colors.dark.textMuted },
  circleLine: { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  circleName: { fontWeight: '800' },
  sep: { color: colors.dark.textMuted },
  kindShort: { color: colors.dark.textSecondary, fontWeight: '700' },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.dark.text,
    letterSpacing: -0.25,
    lineHeight: 21,
    marginBottom: 4,
    minHeight: 42,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.dark.textSecondary,
    fontWeight: '500',
    minHeight: 38,
  },
  thumb: {
    marginTop: 10,
    height: rhythm.circleThreadThumbHeight,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
    gap: 8,
  },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statText: { fontSize: 12, fontWeight: '800', color: colors.dark.text },
});
