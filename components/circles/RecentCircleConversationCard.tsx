import React, { memo, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { colors, borderRadius, rhythm, typography } from '@/theme';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { formatCount, timeAgo } from '@/utils/format';
import { isDemoCatalogMediaUrl } from '@/utils/postPreviewMedia';
import type { RecentCircleActivity } from '@/types';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { getCircleCardFillStyle } from '@/lib/circles/circleThemedCard';

type IonName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  item: RecentCircleActivity;
  accent: string;
  onPress: () => void;
};

function listPreviewUri(url: string | undefined | null): string | undefined {
  const t = url?.trim();
  if (!t || isDemoCatalogMediaUrl(t)) return undefined;
  return t;
}

function PreviewLead({
  uri,
  accent,
  fallbackIcon,
  wrapStyle,
}: {
  uri: string | undefined;
  accent: string;
  fallbackIcon: IonName;
  wrapStyle: StyleProp<ViewStyle>;
}) {
  const show = Boolean(uri);
  return (
    <View style={wrapStyle}>
      {show ? (
        <Image source={{ uri: uri! }} style={styles.leadImage} contentFit="cover" {...pulseImageListThumbProps} />
      ) : (
        <Ionicons name={fallbackIcon} size={22} color={accent} />
      )}
    </View>
  );
}

export const RecentCircleConversationCard = memo(function RecentCircleConversationCard({
  item,
  accent,
  onPress,
}: Props) {
  const { currentTheme: theme } = useAppTheme();
  const cardStyle = useMemo(() => [styles.card, getCircleCardFillStyle(theme)], [theme]);
  const leadWrapStyle = useMemo(
    () => [styles.leadWrap, { borderColor: accent + '44', backgroundColor: theme.surface }],
    [accent, theme.surface],
  );
  const titleStyle = useMemo(() => [styles.title, { color: theme.text }], [theme.text]);
  const previewStyle = useMemo(() => [styles.preview, { color: theme.textMuted }], [theme.textMuted]);
  const metaStyle = useMemo(() => [styles.meta, { color: theme.textMuted }], [theme.textMuted]);
  const dotStyle = useMemo(() => [styles.dot, { color: theme.textMuted }], [theme.textMuted]);
  const timeStyle = useMemo(() => [styles.time, { color: theme.textMuted }], [theme.textMuted]);

  if (item.kind === 'thread') {
    const { thread, lastInvolvedAt } = item;
    const previewRaw = (thread.body ?? '').trim().slice(0, 100);
    const circleLabel = thread.circleName?.trim() || thread.circleSlug || 'Circle';
    const thumbUri = listPreviewUri(thread.mediaThumbUrl);
    return (
      <AppThemedCardShell borderRadius={rhythm.cardRadius} style={styles.touch}>
      <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.touchInner}>
        <View style={cardStyle}>
          <PreviewLead uri={thumbUri} accent={accent} fallbackIcon="chatbubbles-outline" wrapStyle={leadWrapStyle} />
          <View style={styles.body}>
            <Text style={titleStyle} numberOfLines={2}>
              {thread.title}
            </Text>
            <Text style={previewStyle} numberOfLines={1}>
              {previewRaw.length > 0 ? `${previewRaw}${previewRaw.length >= 100 ? '…' : ''}` : '\u00a0'}
            </Text>
            <View style={styles.metaRow}>
              <Text style={[styles.circle, { color: accent }]} numberOfLines={1}>
                {circleLabel}
              </Text>
              <Text style={dotStyle}>·</Text>
              <Text style={metaStyle}>
                {formatCount(thread.replyCount)} {thread.replyCount === 1 ? 'reply' : 'replies'}
              </Text>
              <Text style={dotStyle}>·</Text>
              <Text style={timeStyle}>{timeAgo(lastInvolvedAt)}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
        </View>
      </TouchableOpacity>
      </AppThemedCardShell>
    );
  }

  const w = item;
  const circleLabel = w.communityName?.trim() || w.communitySlug || 'Circle';
  const previewTrim = w.preview.trim();
  const thumbUri = listPreviewUri(w.previewThumbUrl);
  return (
    <AppThemedCardShell borderRadius={rhythm.cardRadius} style={styles.touch}>
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.touchInner}>
      <View style={cardStyle}>
        <PreviewLead uri={thumbUri} accent={accent} fallbackIcon="images-outline" wrapStyle={leadWrapStyle} />
        <View style={styles.body}>
          <Text style={titleStyle} numberOfLines={2}>
            {w.title}
          </Text>
          <Text style={previewStyle} numberOfLines={1}>
            {previewTrim.length > 0 && previewTrim !== w.title ? previewTrim : '\u00a0'}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.circle, { color: accent }]} numberOfLines={1}>
              {circleLabel}
            </Text>
            <Text style={dotStyle}>·</Text>
            <Text style={metaStyle}>
              {formatCount(w.commentCount)} {w.commentCount === 1 ? 'comment' : 'comments'}
            </Text>
            <Text style={dotStyle}>·</Text>
            <Text style={timeStyle}>{timeAgo(w.lastInvolvedAt)}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
      </View>
    </TouchableOpacity>
    </AppThemedCardShell>
  );
});

const styles = StyleSheet.create({
  touch: { borderRadius: rhythm.cardRadius, marginBottom: rhythm.cardGap },
  touchInner: { borderRadius: rhythm.cardRadius },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rhythm.cardRadius,
    paddingVertical: rhythm.cardPaddingMedium,
    paddingHorizontal: rhythm.cardPaddingMedium,
    gap: rhythm.cardPaddingMedium,
    borderWidth: 1,
    minHeight: rhythm.circleConversationMinHeight,
  },
  leadWrap: {
    width: rhythm.avatarSizeMedium,
    height: rhythm.avatarSizeMedium,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark.bg,
    overflow: 'hidden',
  },
  leadImage: {
    width: '100%',
    height: '100%',
  },
  body: { flex: 1, minWidth: 0 },
  title: {
    ...typography.body,
    fontSize: 15,
    fontWeight: '800',
    color: colors.dark.text,
    letterSpacing: -0.2,
    lineHeight: 20,
    minHeight: 40,
  },
  preview: {
    fontSize: 12,
    color: colors.dark.textSecondary,
    marginTop: 4,
    lineHeight: 16,
    minHeight: 16,
    opacity: 0.9,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    minHeight: 16,
  },
  circle: {
    fontSize: 11,
    fontWeight: '800',
    maxWidth: '46%',
  },
  dot: { fontSize: 11, color: colors.dark.textMuted, opacity: 0.7 },
  meta: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.dark.text,
  },
  time: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.dark.textMuted,
  },
});
