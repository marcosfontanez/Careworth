import { describe, expect, it } from 'vitest';
import { postSoundAttachmentToCreateFields } from '@/lib/postSound/payload';
import { parsePostSoundMetadata, postHasAttachedSound } from '@/lib/postSound/types';
import { normalizePostSoundTrim, trimRangeToMs } from '@/lib/postSound/trim';
import {
  applyUploadSoundCredit,
  displaySoundCreditLine,
  isUploadSoundCreditComplete,
} from '@/lib/postSound/credit';

describe('postSoundAttachmentToCreateFields', () => {
  it('maps PulseVerse sound to attributed columns', () => {
    const fields = postSoundAttachmentToCreateFields({
      source: 'pulseverse_sound',
      id: 'post-1',
      sourcePostId: 'post-1',
      title: 'Night shift vibes',
      artist: 'NurseJay',
      mediaUrl: 'https://cdn.example.com/sound.mp4',
    });
    expect(fields.sound_source_post_id).toBe('post-1');
    expect(fields.sound_source_media_url).toBe('https://cdn.example.com/sound.mp4');
    expect(fields.post_sound_source).toBe('pulseverse_sound');
  });

  it('maps uploaded sound to media URL fields', () => {
    const fields = postSoundAttachmentToCreateFields({
      source: 'uploaded_sound',
      id: 'upload-1',
      title: 'My beat',
      mediaUrl: 'https://cdn.example.com/my-sound.m4a',
      fromVideo: true,
    });
    expect(fields.sound_source_post_id).toBeUndefined();
    expect(fields.sound_source_media_url).toBe('https://cdn.example.com/my-sound.m4a');
    expect(fields.post_sound_source).toBe('uploaded_sound');
    expect(fields.post_sound_metadata?.from_video).toBe(true);
  });

  it('requires remote URL for uploaded sound', () => {
    const fields = postSoundAttachmentToCreateFields({
      source: 'uploaded_sound',
      id: 'upload-1',
      title: 'Pending',
      localUri: 'file:///tmp/sound.m4a',
    });
    expect(fields).toEqual({});
  });

  it('maps trim window to start/duration ms', () => {
    const fields = postSoundAttachmentToCreateFields({
      source: 'uploaded_sound',
      id: 'upload-1',
      title: 'My beat',
      mediaUrl: 'https://cdn.example.com/my-sound.m4a',
      trimStartSec: 5,
      trimEndSec: 20,
    });
    expect(fields.post_sound_start_ms).toBe(5000);
    expect(fields.post_sound_duration_ms).toBe(15000);
  });
});

describe('normalizePostSoundTrim', () => {
  it('clamps clip to min/max length', () => {
    const trimmed = normalizePostSoundTrim(120, 10, 80);
    expect(trimmed.trimStartSec).toBe(10);
    expect(trimmed.trimEndSec).toBe(70);
  });

  it('defaults to first 60s when no trim provided', () => {
    const trimmed = normalizePostSoundTrim(180);
    expect(trimmed.trimStartSec).toBe(0);
    expect(trimmed.trimEndSec).toBe(60);
  });
});

describe('trimRangeToMs', () => {
  it('converts seconds to integer ms', () => {
    expect(trimRangeToMs(1.5, 4.5)).toEqual({
      postSoundStartMs: 1500,
      postSoundDurationMs: 3000,
    });
  });
});

describe('parsePostSoundMetadata', () => {
  it('rejects invalid source', () => {
    expect(parsePostSoundMetadata({ source: 'apple_music', title: 'x' })).toBeUndefined();
  });

  it('parses uploaded sound metadata', () => {
    const meta = parsePostSoundMetadata({
      source: 'uploaded_sound',
      title: 'Clip',
      from_video: true,
    });
    expect(meta?.source).toBe('uploaded_sound');
    expect(meta?.from_video).toBe(true);
  });
});

describe('postHasAttachedSound', () => {
  it('detects uploaded sound attachment', () => {
    expect(
      postHasAttachedSound({
        postSoundSource: 'uploaded_sound',
        soundSourceMediaUrl: 'https://cdn.example.com/a.m4a',
      }),
    ).toBe(true);
  });
});

describe('upload sound credit', () => {
  it('requires creator, type, and rights confirmation', () => {
    expect(
      isUploadSoundCreditComplete({
        source: 'uploaded_sound',
        id: 'u1',
        title: 'Beat',
      }),
    ).toBe(false);

    expect(
      isUploadSoundCreditComplete(
        applyUploadSoundCredit(
          { source: 'uploaded_sound', id: 'u1', title: 'Beat' },
          {
            title: 'Beat',
            creditCreatorName: 'DJ Pulse',
            creditType: 'other',
            rightsConfirmed: true,
          },
        ),
      ),
    ).toBe(true);
  });

  it('renders credit line for feed display', () => {
    expect(
      displaySoundCreditLine({
        postSoundSource: 'uploaded_sound',
        postSoundMetadata: {
          source: 'uploaded_sound',
          title: 'Beat',
          credit_creator_name: 'Marco',
          credit_type: 'self',
        },
      }),
    ).toBe('Original · Marco');

    expect(
      displaySoundCreditLine({
        postSoundSource: 'uploaded_sound',
        postSoundMetadata: {
          source: 'uploaded_sound',
          title: 'Beat',
          credit_creator_name: 'Another Artist',
          credit_type: 'other',
        },
      }),
    ).toBe('Credit: Another Artist');
  });

  it('persists credit fields in create payload metadata', () => {
    const fields = postSoundAttachmentToCreateFields(
      applyUploadSoundCredit(
        {
          source: 'uploaded_sound',
          id: 'upload-1',
          title: 'My beat',
          mediaUrl: 'https://cdn.example.com/my-sound.m4a',
        },
        {
          title: 'My beat',
          creditCreatorName: 'Studio X',
          creditType: 'other',
          rightsConfirmed: true,
        },
      ),
    );
    expect(fields.post_sound_metadata?.credit_creator_name).toBe('Studio X');
    expect(fields.post_sound_metadata?.credit_type).toBe('other');
    expect(fields.post_sound_metadata?.rights_confirmed).toBe(true);
    expect(fields.sound_title).toBe('My beat');
  });
});
