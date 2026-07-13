import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  ActionSheetIOS,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenHeader } from '@/components/ui/StackScreenHeader';
import { SoundPreviewBadge } from '@/components/ui/SoundPreviewBadge';
import { SoundPostsGrid } from '@/components/sound/SoundPostsGrid';
import { postsService, savedSoundsService } from '@/services/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { colors, layout, spacing, typography, borderRadius } from '@/theme';
import { postKeys } from '@/lib/queryKeys';
import { resolvePostViewerHref } from '@/lib/postViewerRoute';
import { resolveFeedGradeLookId, tintForLook } from '@/lib/videoFilters';
import { pulseImageFeedHeroProps } from '@/lib/pulseImage';
import { analytics } from '@/lib/analytics';
import { openCreatorWithSound } from '@/lib/sound/soundNavigation';
import { formatCount } from '@/utils/format';
import type { Post } from '@/types';

function usageLabel(count: number): string {
  if (count <= 0) return 'No posts yet';
  if (count === 1) return '1 post';
  return `${formatCount(count)} posts`;
}

export default function SoundDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { postId: postIdRaw } = useLocalSearchParams<{ postId: string }>();
  const postId = decodeURIComponent(Array.isArray(postIdRaw) ? postIdRaw[0] : postIdRaw ?? '').trim();

  useEffect(() => {
    if (!postId) return;
    analytics.track('sound_detail_opened', { sound_post_id: postId });
  }, [postId]);

  const { data: source, isPending: sourceLoading, isError: sourceError } = useQuery({
    queryKey: postKeys.detail(postId, user?.id ?? null),
    queryFn: () => postsService.getById(postId, user?.id ?? null),
    enabled: postId.length > 0,
  });

  const { data: usageCount = 0, isPending: usageLoading } = useQuery({
    queryKey: ['soundUsageCount', postId],
    queryFn: () => postsService.getSoundUsageCount(postId),
    enabled: postId.length > 0,
  });

  const postsQuery = useInfiniteQuery({
    queryKey: ['soundPosts', postId, user?.id ?? ''],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      postsService.getPostsBySound(postId, 24, pageParam, user?.id ?? null),
    getNextPageParam: (last) => last.nextCursor,
    enabled: postId.length > 0,
  });

  const gridPosts = useMemo(() => {
    const fromPages = postsQuery.data?.pages.flatMap((p) => p.posts) ?? [];
    const seen = new Set<string>();
    const out: Post[] = [];
    if (source && !seen.has(source.id)) {
      seen.add(source.id);
      out.push(source);
    }
    for (const p of fromPages) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
    return out;
  }, [postsQuery.data?.pages, source]);

  const previewUrl = source?.soundSourceMediaUrl?.trim() || source?.mediaUrl?.trim() || null;
  const title = source?.soundTitle?.trim() || source?.caption?.trim()?.slice(0, 80) || 'Original sound';
  const artist = source?.creator.displayName || 'PulseVerse Sound';
  const thumb = source?.thumbnailUrl?.trim() || source?.mediaUrl?.trim();

  const { data: isSaved } = useQuery({
    queryKey: ['savedSound', user?.id, postId],
    queryFn: () => savedSoundsService.isSaved(user!.id, postId),
    enabled: !!user?.id && postId.length > 0,
    staleTime: 60_000,
  });

  const toggleSave = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Not signed in');
      return savedSoundsService.toggle(user.id, postId);
    },
    onSuccess: (nowSaved) => {
      queryClient.invalidateQueries({ queryKey: ['savedSound', user?.id, postId] });
      toast.show(nowSaved ? 'Sound saved' : 'Removed from saved sounds', 'success');
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Could not update saved sound';
      toast.show(msg.length > 120 ? `${msg.slice(0, 117)}…` : msg, 'error');
    },
  });

  const openUseSoundMenu = useCallback(() => {
    if (!user?.id) {
      toast.show('Sign in to use this sound', 'info');
      router.push('/auth/login');
      return;
    }
    if (!source?.mediaUrl?.trim() && !source?.soundSourceMediaUrl?.trim()) {
      toast.show('Sound unavailable', 'info');
      return;
    }

    const runVideo = () => openCreatorWithSound(router, postId, 'sound_detail', 'video');
    const runPhoto = () => openCreatorWithSound(router, postId, 'sound_detail', 'photo');

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Record video', 'Photo post', 'Cancel'],
          cancelButtonIndex: 2,
          title: 'Use this sound',
        },
        (i) => {
          if (i === 0) runVideo();
          else if (i === 1) runPhoto();
        },
      );
      return;
    }

    Alert.alert('Use this sound', undefined, [
      { text: 'Record video', onPress: runVideo },
      { text: 'Photo post', onPress: runPhoto },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [user?.id, source, router, postId, toast]);

  const heroGradeTint = useMemo(() => {
    if (!source) return null;
    const id = resolveFeedGradeLookId({ videoLookId: source.videoLookId });
    return id ? tintForLook(id) : null;
  }, [source]);

  const header = (
    <View style={styles.heroBlock}>
      <View style={styles.heroRow}>
        <View style={styles.artWrap}>
          {thumb ? (
            <Image
              source={{ uri: thumb }}
              style={StyleSheet.absoluteFillObject}
              contentFit="cover"
              {...pulseImageFeedHeroProps}
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, styles.artPh]}>
              <Ionicons name="musical-notes" size={28} color={colors.primary.gold} />
            </View>
          )}
          {heroGradeTint ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFillObject, { backgroundColor: heroGradeTint }]}
            />
          ) : null}
          <SoundPreviewBadge
            id={`sound-detail-${postId}`}
            url={previewUrl}
            size={34}
            style={styles.previewBadge}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {artist}
          </Text>
          <Text style={styles.usage}>
            {usageLoading ? '…' : usageLabel(usageCount)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => {
            if (!user?.id) {
              toast.show('Sign in to save sounds', 'info');
              return;
            }
            toggleSave.mutate();
          }}
          accessibilityLabel={isSaved ? 'Remove from saved sounds' : 'Save sound'}
        >
          <Ionicons
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={isSaved ? colors.primary.teal : colors.dark.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionLabel}>Posts using this sound</Text>
    </View>
  );

  const footerPad = insets.bottom + 88;

  if (!postId) {
    return (
      <View style={styles.container}>
        <StackScreenHeader insetTop={insets.top} title="Sound" onPressLeft={() => router.back()} />
        <Text style={styles.muted}>Sound unavailable</Text>
      </View>
    );
  }

  if (sourceLoading) {
    return (
      <View style={styles.container}>
        <StackScreenHeader insetTop={insets.top} title="Sound" onPressLeft={() => router.back()} />
        <ActivityIndicator size="large" color={colors.primary.teal} style={{ marginTop: spacing['4xl'] }} />
      </View>
    );
  }

  if (sourceError || !source) {
    return (
      <View style={styles.container}>
        <StackScreenHeader insetTop={insets.top} title="Sound" onPressLeft={() => router.back()} />
        <Text style={styles.muted}>Sound unavailable</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StackScreenHeader insetTop={insets.top} title="Sound" onPressLeft={() => router.back()} />

      <SoundPostsGrid
        posts={gridPosts}
        onPressPost={(item) => router.push(resolvePostViewerHref(item))}
        onEndReached={() => {
          if (postsQuery.hasNextPage && !postsQuery.isFetchingNextPage) {
            void postsQuery.fetchNextPage();
          }
        }}
        loadingMore={postsQuery.isFetchingNextPage}
        ListHeaderComponent={header}
        contentPaddingBottom={footerPad}
      />

      <LinearGradient
        colors={['rgba(8,12,22,0)', 'rgba(8,12,22,0.92)', colors.dark.bg]}
        style={[styles.ctaWrap, { paddingBottom: insets.bottom + 12 }]}
        pointerEvents="box-none"
      >
        <TouchableOpacity style={styles.ctaBtn} activeOpacity={0.88} onPress={openUseSoundMenu}>
          <Ionicons name="musical-notes" size={18} color={colors.dark.text} />
          <Text style={styles.ctaText}>Use this sound</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark.bg },
  muted: { ...typography.body, color: colors.dark.textMuted, padding: layout.screenPadding },
  heroBlock: { paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm },
  heroRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  artWrap: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: colors.dark.cardAlt,
  },
  artPh: { alignItems: 'center', justifyContent: 'center' },
  previewBadge: { position: 'absolute', right: 6, bottom: 6 },
  title: { ...typography.h3, color: colors.dark.text },
  artist: { ...typography.bodySmall, color: colors.dark.textSecondary },
  usage: { ...typography.caption, color: colors.primary.teal, fontWeight: '700' },
  saveBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dark.cardAlt,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  sectionLabel: { ...typography.sectionLabel, color: colors.dark.text, marginTop: spacing.sm },
  ctaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 24,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primary.teal,
  },
  ctaText: { fontSize: 15, fontWeight: '800', color: colors.dark.text },
});
