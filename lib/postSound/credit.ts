import type { PostSoundAttachment, PostSoundMetadata, PostSoundCreditType } from './types';

export type { PostSoundCreditType };

export const POST_SOUND_CREDIT_TITLE_MAX = 80;
export const POST_SOUND_CREDIT_CREATOR_MAX = 80;

export function isUploadSoundCreditComplete(
  attachment: PostSoundAttachment | null | undefined,
): boolean {
  if (!attachment || attachment.source !== 'uploaded_sound') return true;
  if (!attachment.title?.trim()) return false;
  if (!attachment.creditType) return false;
  if (!attachment.rightsConfirmed) return false;
  const creator = resolveCreditCreatorName(attachment);
  return creator.length >= 2;
}

export function resolveCreditCreatorName(attachment: PostSoundAttachment): string {
  return (
    attachment.creditCreatorName?.trim() ||
    attachment.artist?.trim() ||
    ''
  );
}

export function applyUploadSoundCredit(
  attachment: PostSoundAttachment,
  input: {
    title: string;
    creditCreatorName: string;
    creditType: PostSoundCreditType;
    rightsConfirmed: boolean;
  },
): PostSoundAttachment {
  const title = input.title.trim().slice(0, POST_SOUND_CREDIT_TITLE_MAX) || attachment.title;
  const creditCreatorName = input.creditCreatorName
    .trim()
    .slice(0, POST_SOUND_CREDIT_CREATOR_MAX);

  return {
    ...attachment,
    title,
    creditCreatorName,
    artist: creditCreatorName,
    creditType: input.creditType,
    rightsConfirmed: input.rightsConfirmed,
  };
}

export function displaySoundCreditLine(
  post: {
    postSoundSource?: string;
    postSoundMetadata?: PostSoundMetadata;
  },
): string {
  if (post.postSoundSource !== 'uploaded_sound') return '';

  const meta = post.postSoundMetadata;
  const creator =
    meta?.credit_creator_name?.trim() || meta?.artist?.trim() || '';
  if (!creator) return 'Credit required';

  if (meta?.credit_type === 'self') return `Original · ${creator}`;
  if (meta?.credit_type === 'other') return `Credit: ${creator}`;
  return `Credit: ${creator}`;
}

export function displaySoundCreditLineForAttachment(
  attachment: PostSoundAttachment,
): string {
  const creator = resolveCreditCreatorName(attachment);
  if (!creator) return 'Credit required';
  if (attachment.creditType === 'self') return `Original · ${creator}`;
  if (attachment.creditType === 'other') return `Credit: ${creator}`;
  return `Credit: ${creator}`;
}
