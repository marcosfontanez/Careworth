import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
  type ListRenderItemInfo,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@/types';
import { colors, borderRadius, spacing, typography } from '@/theme';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { resolveFeedGradeLookId, tintForLook } from '@/lib/videoFilters';

const SCREEN_W = Dimensions.get('window').width;
const GRID_GAP = 2;
const NUM_COLUMNS = 3;
const TILE = Math.floor((SCREEN_W - spacing.md * 2 - GRID_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS);

type Props = {
  posts: Post[];
  onPressPost: (post: Post) => void;
  onEndReached?: () => void;
  loadingMore?: boolean;
  ListHeaderComponent?: React.ReactElement | null;
  contentPaddingBottom: number;
};

function thumbUri(post: Post): string | undefined {
  const extra = post.additionalMedia?.[0];
  return post.thumbnailUrl?.trim() || post.mediaUrl?.trim() || (typeof extra === 'string' ? extra.trim() : undefined);
}

function SoundPostTile({ post, onPress }: { post: Post; onPress: () => void }) {
  const uri = thumbUri(post);
  const look = resolveFeedGradeLookId({ videoLookId: post.videoLookId });
  const tint = look ? tintForLook(look) : null;
  const isVideo = post.type === 'video';
  const isCarousel = (post.additionalMedia?.length ?? 0) > 0;

  return (
    <TouchableOpacity style={styles.tile} activeOpacity={0.88} onPress={onPress}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFillObject} contentFit="cover" {...pulseImageListThumbProps} />
      ) : (
        <View style={[StyleSheet.absoluteFillObject, styles.tilePh]} />
      )}
      {tint ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: tint }]} />
      ) : null}
      <View style={styles.tileBadgeRow}>
        {isVideo ? (
          <View style={styles.badge}>
            <Ionicons name="play" size={10} color="#FFF" />
          </View>
        ) : null}
        {isCarousel ? (
          <View style={styles.badge}>
            <Ionicons name="copy-outline" size={10} color="#FFF" />
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

/** 3-column grid of posts that share a sound. */
export function SoundPostsGrid({
  posts,
  onPressPost,
  onEndReached,
  loadingMore,
  ListHeaderComponent,
  contentPaddingBottom,
}: Props) {
  const renderItem = ({ item }: ListRenderItemInfo<Post>) => (
    <SoundPostTile post={item} onPress={() => onPressPost(item)} />
  );

  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => item.id}
      numColumns={NUM_COLUMNS}
      renderItem={renderItem}
      columnWrapperStyle={styles.row}
      contentContainerStyle={{ paddingBottom: contentPaddingBottom, paddingHorizontal: spacing.md }}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={
        <Text style={styles.empty}>No posts using this sound yet.</Text>
      }
      ListFooterComponent={
        loadingMore ? (
          <Text style={styles.loadingMore}>Loading more…</Text>
        ) : null
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  row: { gap: GRID_GAP, marginBottom: GRID_GAP },
  tile: {
    width: TILE,
    height: Math.round(TILE * 1.35),
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    backgroundColor: colors.dark.cardAlt,
  },
  tilePh: { backgroundColor: colors.dark.border },
  tileBadgeRow: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    ...typography.bodySmall,
    color: colors.dark.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  loadingMore: {
    ...typography.caption,
    color: colors.dark.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
});
