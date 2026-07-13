import type { Post } from '@/types';
import { displaySoundArtist, displaySoundTitle } from '@/lib/postSound/types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSoundPageUuid(value: string | null | undefined): boolean {
  return UUID_RE.test(String(value ?? '').trim());
}

export type SoundPageRef =
  | {
      kind: 'page';
      soundPostId: string;
      title: string;
      artist: string;
      isReusable: true;
    }
  | {
      kind: 'unavailable';
      reason: 'uploaded_only' | 'missing_id' | 'restricted';
      message: string;
    };

/** Resolve a Feed post → canonical PulseVerse sound page id (source video post UUID). */
export function resolveSoundPageFromPost(post: Post): SoundPageRef {
  const title = displaySoundTitle(post);
  const artist = displaySoundArtist(post) || post.creator.displayName;

  if (post.postSoundSource === 'uploaded_sound' && !post.soundSourcePostId?.trim()) {
    return {
      kind: 'unavailable',
      reason: 'uploaded_only',
      message: "This sound can't be reused",
    };
  }

  const borrowedId = post.soundSourcePostId?.trim();
  if (borrowedId && isSoundPageUuid(borrowedId)) {
    return { kind: 'page', soundPostId: borrowedId, title, artist, isReusable: true };
  }

  if (post.postSoundSource === 'pulseverse_sound') {
    const pulseId = post.postSoundId?.trim();
    if (pulseId && isSoundPageUuid(pulseId)) {
      return { kind: 'page', soundPostId: pulseId, title, artist, isReusable: true };
    }
  }

  if (
    post.type === 'video' &&
    post.mediaUrl?.trim() &&
    !borrowedId &&
    !post.stitchSourcePostId?.trim()
  ) {
    return {
      kind: 'page',
      soundPostId: post.id,
      title: post.soundTitle?.trim() || title,
      artist: post.creator.displayName,
      isReusable: true,
    };
  }

  if (post.soundTitle?.trim() && post.soundSourceMediaUrl?.trim() && !borrowedId) {
    return {
      kind: 'unavailable',
      reason: 'missing_id',
      message: 'Sound unavailable',
    };
  }

  return {
    kind: 'unavailable',
    reason: 'missing_id',
    message: 'Sound unavailable',
  };
}
