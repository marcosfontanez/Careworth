import type { Router } from 'expo-router';
import type { Post } from '@/types';
import { analytics } from '@/lib/analytics';
import { resolveSoundPageFromPost } from '@/lib/sound/resolveSoundPage';

type ToastLike = { show: (message: string, type?: 'info' | 'error' | 'success') => void };

export function openSoundDetailFromPost(
  router: Pick<Router, 'push'>,
  post: Post,
  toast?: ToastLike,
): boolean {
  const ref = resolveSoundPageFromPost(post);
  if (ref.kind !== 'page') {
    analytics.track('feed_sound_tapped', {
      result: 'unavailable',
      reason: ref.reason,
      post_id: post.id,
    });
    toast?.show(ref.message, 'info');
    return false;
  }

  analytics.track('feed_sound_tapped', {
    result: 'opened',
    sound_post_id: ref.soundPostId,
    post_id: post.id,
  });
  router.push(`/sound/${encodeURIComponent(ref.soundPostId)}`);
  return true;
}

export function openCreatorWithSound(
  router: Pick<Router, 'push'>,
  soundPostId: string,
  surface: 'sound_detail' | 'feed_menu',
  mode: 'video' | 'photo' = 'video',
): void {
  analytics.track('use_this_sound_tapped', {
    sound_post_id: soundPostId,
    surface,
    target: mode,
  });
  analytics.track('creator_opened_with_preselected_sound', {
    sound_post_id: soundPostId,
    surface,
    target: mode,
  });

  if (mode === 'photo') {
    router.push(`/create/image?soundPostId=${encodeURIComponent(soundPostId)}`);
    return;
  }
  router.push(`/create/video?mode=record&soundPostId=${encodeURIComponent(soundPostId)}`);
}
