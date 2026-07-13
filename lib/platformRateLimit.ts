/**
 * Maps server-side platform rate-limit exceptions to friendly user copy.
 * Server raises: platform_rate_limit:<message_key>:<retry_after_seconds>
 */

export const PLATFORM_RATE_LIMIT_MESSAGES: Record<string, string> = {
  generic_slowdown: 'Slow down a little — you can try again soon.',
  comment_fast:
    "You're commenting pretty fast. Take a short break and try again soon.",
  follow_limit: 'You can follow more people later.',
  pulse_board_limit:
    "You've left a few messages already. Try again later.",
  circle_limit:
    'This post has already been shared to multiple Circles. Try customizing it before posting again.',
  report_limit:
    'Thanks for helping keep PulseVerse safe. You can submit more reports later.',
  gift_fast: 'Gift activity is moving fast. Please wait a moment and try again.',
  post_limit: 'Give it a moment before posting again.',
  like_fast: 'Slow down a little — you can try again soon.',
  duplicate_content: 'Try writing something a little different before posting again.',
};

const PLATFORM_RATE_LIMIT_PREFIX = 'platform_rate_limit:';

export type PlatformRateLimitError = {
  messageKey: string;
  retryAfterSeconds: number | null;
  rawMessage: string;
};

/** Parse a Postgres/API error message for platform_rate_limit exceptions. */
export function parsePlatformRateLimitError(err: unknown): PlatformRateLimitError | null {
  const msg =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: string }).message ?? '')
      : typeof err === 'string'
        ? err
        : '';

  if (!msg.includes(PLATFORM_RATE_LIMIT_PREFIX)) return null;

  const tail = msg.slice(msg.indexOf(PLATFORM_RATE_LIMIT_PREFIX) + PLATFORM_RATE_LIMIT_PREFIX.length);
  const parts = tail.split(':');
  const messageKey = parts[0]?.trim() || 'generic_slowdown';
  const retryRaw = parts[1]?.trim();
  const retryAfterSeconds =
    retryRaw && /^\d+$/.test(retryRaw) ? Number.parseInt(retryRaw, 10) : null;

  return { messageKey, retryAfterSeconds, rawMessage: msg };
}

/** User-facing copy — never exposes exact internal limits. */
export function platformRateLimitUserMessage(err: unknown): string | null {
  const parsed = parsePlatformRateLimitError(err);
  if (!parsed) return null;
  return (
    PLATFORM_RATE_LIMIT_MESSAGES[parsed.messageKey] ??
    PLATFORM_RATE_LIMIT_MESSAGES.generic_slowdown
  );
}

/**
 * Merge platform rate-limit mapping with a domain-specific mapper.
 * Falls back to generic Postgres message when not a rate-limit error.
 */
export function mapActionError(
  err: unknown,
  domainMapper?: (err: unknown) => string | null,
): string {
  const platform = platformRateLimitUserMessage(err);
  if (platform) return platform;

  if (domainMapper) {
    const mapped = domainMapper(err);
    if (mapped) return mapped;
  }

  const msg =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: string }).message ?? '')
      : '';
  return msg.trim() || 'Something went wrong. Please try again.';
}
