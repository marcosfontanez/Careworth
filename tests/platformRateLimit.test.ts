import { describe, expect, it } from 'vitest';
import {
  PLATFORM_RATE_LIMIT_MESSAGES,
  parsePlatformRateLimitError,
  platformRateLimitUserMessage,
} from '@/lib/platformRateLimit';

describe('platformRateLimit', () => {
  it('parses server exception format', () => {
    const parsed = parsePlatformRateLimitError({
      message: 'platform_rate_limit:comment_fast:3600',
    });
    expect(parsed?.messageKey).toBe('comment_fast');
    expect(parsed?.retryAfterSeconds).toBe(3600);
  });

  it('maps known keys to friendly copy without exposing limits', () => {
    const msg = platformRateLimitUserMessage({
      message: 'platform_rate_limit:follow_limit:7200',
    });
    expect(msg).toBe(PLATFORM_RATE_LIMIT_MESSAGES.follow_limit);
    expect(msg).not.toMatch(/\d+/);
    expect(msg?.toLowerCase()).not.toContain('bot');
  });

  it('falls back for unknown keys', () => {
    expect(
      platformRateLimitUserMessage({ message: 'platform_rate_limit:unknown_key:60' }),
    ).toBe(PLATFORM_RATE_LIMIT_MESSAGES.generic_slowdown);
  });
});
