import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Post } from '@/types';
import { displaySoundArtist, displaySoundTitle } from '@/lib/postSound/types';
import { displaySoundCreditLine } from '@/lib/postSound/credit';
import { openSoundDetailFromPost } from '@/lib/sound/soundNavigation';
import { useRouter } from 'expo-router';
import { useToast } from '@/components/ui/Toast';
import { colors, typography } from '@/theme';

type Props = {
  post: Post;
  isActive?: boolean;
};

/** Compact sound chip on photo/carousel feed cells. */
export function FeedAttachedSoundRail({ post, isActive = true }: Props) {
  const router = useRouter();
  const toast = useToast();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isActive) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 14000, useNativeDriver: true }),
    );
    loop.start();
    return () => {
      loop.stop();
      spin.stopAnimation();
    };
  }, [isActive, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const title = displaySoundTitle(post);
  const isUploaded = post.postSoundSource === 'uploaded_sound';
  const artist = isUploaded
    ? displaySoundCreditLine(post) || displaySoundArtist(post)
    : displaySoundArtist(post) || 'PulseVerse Sound';

  return (
    <TouchableOpacity
      style={styles.wrap}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        openSoundDetailFromPost(router, post, toast);
      }}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Sound: ${title}. Open sound page.`}
    >
      <Animated.View style={[styles.discOuter, { transform: [{ rotate }] }]}>
        <View style={styles.discInner}>
          <Ionicons name="musical-notes" size={22} color={colors.dark.text} />
        </View>
      </Animated.View>
      <Text style={[styles.line, typography.overlayMicro]} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.sub} numberOfLines={1}>
        {artist}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', maxWidth: 76, gap: 4 },
  discOuter: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.92)',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.dark.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    color: colors.onVideo.primary,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  sub: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.onVideo.mutedStrong,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
