import type { PostSoundAttachment } from './types';
import { attachmentToMetadata } from './types';
import { trimRangeToMs } from './trim';

/** Maps composer attachment → postsService.create fields. */
export function postSoundAttachmentToCreateFields(attachment: PostSoundAttachment | null | undefined): {
  sound_title?: string;
  sound_source_post_id?: string;
  sound_source_media_url?: string;
  post_sound_source?: 'pulseverse_sound' | 'uploaded_sound';
  post_sound_id?: string;
  post_sound_metadata?: ReturnType<typeof attachmentToMetadata>;
  post_sound_start_ms?: number;
  post_sound_duration_ms?: number;
} {
  if (!attachment?.id?.trim() || !attachment.title?.trim()) return {};

  const meta = attachmentToMetadata(attachment);
  const creditedName = attachment.creditCreatorName?.trim() || attachment.artist?.trim();
  const soundTitle =
    attachment.source === 'uploaded_sound'
      ? attachment.title.trim().slice(0, 120)
      : creditedName
        ? `${attachment.title.trim()} — ${creditedName}`.slice(0, 120)
        : attachment.title.trim().slice(0, 120);

  const trimMs =
    attachment.trimStartSec != null &&
    attachment.trimEndSec != null &&
    Number.isFinite(attachment.trimStartSec) &&
    Number.isFinite(attachment.trimEndSec)
      ? trimRangeToMs(attachment.trimStartSec, attachment.trimEndSec)
      : null;

  const trimFields = trimMs
    ? {
        post_sound_start_ms: trimMs.postSoundStartMs,
        post_sound_duration_ms: trimMs.postSoundDurationMs,
      }
    : {};

  if (attachment.source === 'pulseverse_sound') {
    const sourcePostId = (attachment.sourcePostId ?? attachment.id).trim();
    const mediaUrl = attachment.mediaUrl?.trim();
    return {
      sound_title: soundTitle,
      sound_source_post_id: sourcePostId,
      ...(mediaUrl ? { sound_source_media_url: mediaUrl } : {}),
      post_sound_source: 'pulseverse_sound',
      post_sound_id: sourcePostId,
      post_sound_metadata: meta,
      ...trimFields,
    };
  }

  const mediaUrl = attachment.mediaUrl?.trim();
  if (!mediaUrl) return {};

  return {
    sound_title: soundTitle,
    sound_source_media_url: mediaUrl,
    post_sound_source: 'uploaded_sound',
    post_sound_id: attachment.id.trim().slice(0, 120),
    post_sound_metadata: meta,
    ...trimFields,
  };
}
