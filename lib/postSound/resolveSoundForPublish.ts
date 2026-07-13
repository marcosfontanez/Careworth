import { storageService } from '@/lib/storage';
import type { PostSoundAttachment } from './types';

/** Uploads a local sound file to Storage before post insert. */
export async function resolveSoundAttachmentForPublish(
  userId: string,
  attachment: PostSoundAttachment | null,
): Promise<PostSoundAttachment | null> {
  if (!attachment) return null;
  if (attachment.source !== 'uploaded_sound') return attachment;

  const remote = attachment.mediaUrl?.trim();
  const local = attachment.localUri?.trim();
  if (remote && !local) return attachment;
  if (!local) return null;

  const url = await storageService.uploadPostMedia(userId, {
    uri: local,
    type: attachment.mimeType,
    name: attachment.fileName ?? (attachment.fromVideo ? 'sound-from-video.mp4' : 'sound.m4a'),
  });

  return {
    ...attachment,
    mediaUrl: url,
    localUri: undefined,
  };
}
