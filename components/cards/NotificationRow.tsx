import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BorderedAvatar } from '@/components/borders/BorderedAvatar';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '@/theme';
import { timeAgo } from '@/utils/format';
import { avatarThumb } from '@/lib/storage';
import type { NotificationItem } from '@/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { isLightAppThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';
import { usesSemanticThemeRecipes, getSoftCardStyle } from '@/theme/appThemeSemantics';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';

const typeConfig: Record<string, { name: string; color: string; bg: string; action?: string }> = {
  new_follower: { name: 'person-add', color: colors.primary.royal, bg: colors.primary.royal + '18', action: 'Follow Back' },
  like: { name: 'heart', color: colors.status.error, bg: colors.status.error + '18', action: 'View' },
  save: { name: 'bookmark', color: colors.primary.gold, bg: colors.primary.gold + '18', action: 'View' },
  share: { name: 'paper-plane', color: colors.primary.royal, bg: colors.primary.royal + '18', action: 'View' },
  comment: { name: 'chatbubble', color: colors.primary.teal, bg: colors.primary.teal + '18', action: 'Reply' },
  reply: { name: 'chatbubble-ellipses', color: colors.primary.teal, bg: colors.primary.teal + '18', action: 'Reply' },
  circle_thread_reply: {
    name: 'chatbubble-ellipses',
    color: colors.primary.teal,
    bg: colors.primary.teal + '18',
    action: 'View',
  },
  mention: { name: 'at', color: colors.primary.teal, bg: colors.primary.teal + '22', action: 'View' },
  community_invite: { name: 'people', color: colors.status.invite, bg: colors.status.invite + '18', action: 'Join' },
  circle_new_post: { name: 'albums', color: colors.primary.teal, bg: colors.primary.teal + '18', action: 'View' },
  circle_post_digest: {
    name: 'albums-outline',
    color: colors.primary.teal,
    bg: colors.primary.teal + '18',
    action: 'Open',
  },
  creator_new_post: {
    name: 'notifications',
    color: colors.primary.teal,
    bg: colors.primary.teal + '18',
    action: 'View',
  },
  job_alert: { name: 'briefcase', color: colors.primary.gold, bg: colors.primary.gold + '18' },
  badge_earned: { name: 'ribbon', color: colors.primary.gold, bg: colors.primary.gold + '18' },
  tier_up: { name: 'pulse', color: '#F59E0B', bg: 'rgba(245,158,11,0.18)', action: 'View' },
  live_go_live: { name: 'radio', color: '#EF4444', bg: 'rgba(239,68,68,0.18)', action: 'Watch' },
  live_stream_live: { name: 'radio', color: '#EF4444', bg: 'rgba(239,68,68,0.18)', action: 'Watch' },
};

interface Props {
  notification: NotificationItem;
  onPress: () => void;
  /** Opens the actor's Pulse page; tap targets stay separate from the row's notification action. */
  onAvatarPress?: () => void;
  themed?: boolean;
}

export function NotificationRow({ notification, onPress, onAvatarPress, themed = false }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const recipeThemed = themed && usesSemanticThemeRecipes(theme.key);
  const lightThemed = themed && isLightAppThemeKey(theme.key);
  const premiumPackThemed = themed && isPremiumPackThemeKey(theme.key);
  const cfg = typeConfig[notification.type] ?? { name: 'notifications', color: colors.dark.textMuted, bg: colors.dark.card };

  const avatarBlock = (
    <View style={styles.avatarWrap}>
      <BorderedAvatar
        size={46}
        avatarUrl={avatarThumb(notification.actor.avatarUrl, 48)}
        ringColor={recipeThemed || lightThemed ? theme.border : colors.dark.border}
        pulseAvatarFrame={notification.actor.pulseAvatarFrame}
        ownerDisplayName={notification.actor.displayName}
      />
      <View style={[styles.typeBadge, { backgroundColor: cfg.color }]} pointerEvents="none">
        <Ionicons name={cfg.name as any} size={10} color={colors.dark.text} />
      </View>
    </View>
  );

  const surfaceThemed = recipeThemed || lightThemed;

  const row = (
    <View
      style={[
        styles.row,
        surfaceThemed
          ? {
              backgroundColor: premiumPackThemed ? 'transparent' : theme.card,
              borderBottomColor: theme.semantics.sectionDivider,
            }
          : null,
        premiumPackThemed ? getSoftCardStyle(theme) : null,
        !notification.read && (surfaceThemed ? { backgroundColor: premiumPackThemed ? theme.cardAlt : theme.selectedBackground } : styles.unread),
      ]}
    >
      {onAvatarPress ? (
        <TouchableOpacity
          onPress={onAvatarPress}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          {avatarBlock}
        </TouchableOpacity>
      ) : (
        avatarBlock
      )}
      <TouchableOpacity style={styles.bodyTouchable} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.body}>
          <Text style={[styles.message, surfaceThemed ? { color: theme.text } : null]} numberOfLines={3}>
            {notification.message}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.time, surfaceThemed ? { color: theme.textMuted } : null]}>
              {timeAgo(notification.createdAt)}
            </Text>
            {cfg.action && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: cfg.bg, borderColor: cfg.color + '38' }]}
                onPress={onPress}
                activeOpacity={0.75}
              >
                <Text style={[styles.actionText, { color: cfg.color }]}>{cfg.action}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {!notification.read ? <View style={styles.dot} /> : null}
      </TouchableOpacity>
    </View>
  );

  if (premiumPackThemed) {
    return (
      <AppThemedCardShell borderRadius={borderRadius.lg} style={{ marginHorizontal: spacing.sm, marginBottom: spacing.xs }}>
        {row}
      </AppThemedCardShell>
    );
  }

  return row;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dark.borderSubtle,
  },
  unread: { backgroundColor: colors.primary.teal + '0A' },
  avatarWrap: { position: 'relative', marginTop: 2 },
  bodyTouchable: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  typeBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5, borderColor: colors.dark.bg,
  },
  body: { flex: 1 },
  message: { ...typography.body, fontSize: 14, color: colors.dark.text, lineHeight: 20, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs + 2, gap: spacing.sm + 2 },
  time: { ...typography.caption, color: colors.dark.textMuted },
  actionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: borderRadius.md - 2,
    borderWidth: 1,
  },
  actionText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary.teal, marginTop: spacing.xs + 2 },
});
