import { describe, expect, it } from 'vitest';
import { resolveSoundPageFromPost } from '@/lib/sound/resolveSoundPage';
import type { Post } from '@/types';

const basePost = {
  id: '11111111-1111-4111-8111-111111111111',
  creatorId: 'c1',
  type: 'video' as const,
  caption: '',
  createdAt: '2026-01-01T00:00:00Z',
  creator: { id: 'c1', displayName: 'Creator' },
} as Post;

describe('resolveSoundPageFromPost', () => {
  it('uses borrowed sound source post id', () => {
    const ref = resolveSoundPageFromPost({
      ...basePost,
      soundSourcePostId: '22222222-2222-4222-8222-222222222222',
      soundTitle: 'Night shift',
    });
    expect(ref.kind).toBe('page');
    if (ref.kind === 'page') {
      expect(ref.soundPostId).toBe('22222222-2222-4222-8222-222222222222');
    }
  });

  it('treats original video as its own sound page', () => {
    const ref = resolveSoundPageFromPost({
      ...basePost,
      mediaUrl: 'https://cdn.example.com/v.mp4',
      soundTitle: 'My original',
    });
    expect(ref.kind).toBe('page');
    if (ref.kind === 'page') {
      expect(ref.soundPostId).toBe(basePost.id);
    }
  });

  it('blocks uploaded-only sounds without reuse id', () => {
    const ref = resolveSoundPageFromPost({
      ...basePost,
      type: 'image',
      postSoundSource: 'uploaded_sound',
      soundTitle: 'Upload',
      soundSourceMediaUrl: 'https://cdn.example.com/a.m4a',
    });
    expect(ref.kind).toBe('unavailable');
    if (ref.kind === 'unavailable') {
      expect(ref.reason).toBe('uploaded_only');
    }
  });
});
