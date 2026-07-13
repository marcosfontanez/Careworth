import type { Post } from '@/types';
import type { PostSoundAttachment } from './types';

/** Build composer attachment from a PulseVerse source video post. */
export function buildPulseverseAttachmentFromPost(source: Post): PostSoundAttachment | null {
  const mediaUrl = source.soundSourceMediaUrl?.trim() || source.mediaUrl?.trim();
  if (!mediaUrl) return null;

  const title =
    source.soundTitle?.trim() ||
    source.caption?.trim()?.slice(0, 80) ||
    'Original sound';

  return {
    source: 'pulseverse_sound',
    id: source.id,
    sourcePostId: source.id,
    title,
    artist: source.creator.displayName,
    artworkUrl: source.thumbnailUrl?.trim() || undefined,
    mediaUrl,
  };
}
