/** Photo/carousel soundtrack — PulseVerse catalog or user-uploaded audio/video-as-audio. */

export type PostSoundSource = 'pulseverse_sound' | 'uploaded_sound';

/** Uploaded sound — uploader created it or is crediting another creator. */
export type PostSoundCreditType = 'self' | 'other';

export interface PostSoundMetadata {
  source: PostSoundSource;
  title: string;
  artist?: string;
  artwork_url?: string;
  duration_ms?: number;
  /** True when the upload came from a video file (audio-only playback on the post). */
  from_video?: boolean;
  /** Original filename when uploaded from device. */
  original_filename?: string;
  /** Display name of the credited audio creator (uploads). */
  credit_creator_name?: string;
  credit_type?: PostSoundCreditType;
  /** Uploader attested they have rights and credit is accurate. */
  rights_confirmed?: boolean;
}

/** Composer + feed-facing attachment before persistence. */
export interface PostSoundAttachment {
  source: PostSoundSource;
  id: string;
  title: string;
  artist?: string;
  artworkUrl?: string;
  /** Remote URL after upload, or local file URI for preview before publish. */
  mediaUrl?: string;
  /** Local device URI — uploaded to Storage at publish time. */
  localUri?: string;
  mimeType?: string;
  fileName?: string;
  /** PulseVerse catalog — source video post id. */
  sourcePostId?: string;
  durationMs?: number;
  /** User upload came from a video clip (we play audio only on the photo post). */
  fromVideo?: boolean;
  /** Total source length in seconds (for trim UI). */
  durationSec?: number;
  /** Selected clip window in seconds. */
  trimStartSec?: number;
  trimEndSec?: number;
  /** Credited creator for uploads (required before publish). */
  creditCreatorName?: string;
  creditType?: PostSoundCreditType;
  rightsConfirmed?: boolean;
}

export interface PostSoundFields {
  postSoundSource?: PostSoundSource;
  postSoundId?: string;
  postSoundMetadata?: PostSoundMetadata;
  postSoundStartMs?: number;
  postSoundDurationMs?: number;
}

export function parsePostSoundMetadata(raw: unknown): PostSoundMetadata | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const row = raw as Record<string, unknown>;
  const source = row.source != null ? String(row.source).trim() : '';
  if (source !== 'pulseverse_sound' && source !== 'uploaded_sound') return undefined;
  const title = row.title != null ? String(row.title).trim() : '';
  if (!title) return undefined;
  const meta: PostSoundMetadata = { source, title };
  if (row.artist != null && String(row.artist).trim()) meta.artist = String(row.artist).trim();
  if (row.artwork_url != null && String(row.artwork_url).trim()) {
    meta.artwork_url = String(row.artwork_url).trim();
  }
  if (row.duration_ms != null && Number.isFinite(Number(row.duration_ms))) {
    meta.duration_ms = Math.max(0, Math.floor(Number(row.duration_ms)));
  }
  if (row.from_video === true) meta.from_video = true;
  if (row.original_filename != null && String(row.original_filename).trim()) {
    meta.original_filename = String(row.original_filename).trim().slice(0, 120);
  }
  if (row.credit_creator_name != null && String(row.credit_creator_name).trim()) {
    meta.credit_creator_name = String(row.credit_creator_name).trim().slice(0, 80);
  }
  if (row.credit_type === 'self' || row.credit_type === 'other') {
    meta.credit_type = row.credit_type;
  }
  if (row.rights_confirmed === true) meta.rights_confirmed = true;
  return meta;
}

export function attachmentToMetadata(attachment: PostSoundAttachment): PostSoundMetadata {
  const meta: PostSoundMetadata = {
    source: attachment.source,
    title: attachment.title,
  };
  if (attachment.artist?.trim()) meta.artist = attachment.artist.trim();
  if (attachment.artworkUrl?.trim()) meta.artwork_url = attachment.artworkUrl.trim();
  if (attachment.durationMs != null && Number.isFinite(attachment.durationMs)) {
    meta.duration_ms = Math.max(0, Math.floor(attachment.durationMs));
  }
  if (attachment.fromVideo) meta.from_video = true;
  if (attachment.fileName?.trim()) meta.original_filename = attachment.fileName.trim();
  if (attachment.creditCreatorName?.trim()) {
    meta.credit_creator_name = attachment.creditCreatorName.trim().slice(0, 80);
  }
  if (attachment.creditType === 'self' || attachment.creditType === 'other') {
    meta.credit_type = attachment.creditType;
  }
  if (attachment.rightsConfirmed) meta.rights_confirmed = true;
  return meta;
}

export function postHasAttachedSound(post: {
  postSoundSource?: string;
  postSoundMetadata?: PostSoundMetadata;
  soundSourcePostId?: string;
  soundSourceMediaUrl?: string;
  soundTitle?: string;
}): boolean {
  if (post.postSoundSource === 'uploaded_sound' && post.soundSourceMediaUrl?.trim()) return true;
  if (post.postSoundSource === 'pulseverse_sound' && post.soundSourcePostId?.trim()) return true;
  if (post.soundSourcePostId?.trim() && post.soundTitle?.trim()) return true;
  if (
    post.soundSourceMediaUrl?.trim() &&
    post.soundTitle?.trim() &&
    !post.soundSourcePostId?.trim()
  ) {
    return true;
  }
  return false;
}

export function displaySoundTitle(post: {
  soundTitle?: string;
  postSoundMetadata?: PostSoundMetadata;
}): string {
  const t = post.soundTitle?.trim() || post.postSoundMetadata?.title?.trim();
  return t || 'Sound';
}

export function displaySoundArtist(post: {
  postSoundMetadata?: PostSoundMetadata;
  postSoundSource?: PostSoundSource;
}): string {
  if (post.postSoundSource === 'uploaded_sound') {
    const credit =
      post.postSoundMetadata?.credit_creator_name?.trim() ||
      post.postSoundMetadata?.artist?.trim();
    if (credit) {
      if (post.postSoundMetadata?.credit_type === 'self') return `Original · ${credit}`;
      return `Credit: ${credit}`;
    }
    return 'Credit required';
  }

  const artist = post.postSoundMetadata?.artist?.trim();
  if (artist) return artist;
  if (post.postSoundSource === 'pulseverse_sound') return 'PulseVerse Sound';
  return '';
}

export function soundAttachmentPreviewUri(attachment: PostSoundAttachment | null): string | undefined {
  if (!attachment) return undefined;
  return attachment.localUri?.trim() || attachment.mediaUrl?.trim() || undefined;
}
