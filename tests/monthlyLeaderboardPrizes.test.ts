import { describe, expect, it } from 'vitest';

import {
  formatMonthlyLeaderboardAwardLabel,
  leaderboardCollectionForFrame,
  monthKeyFromLeaderboardPrizeFrame,
  parseMonthlyLeaderboardPrizeSlug,
  referenceDateForLeaderboardFrame,
} from '@/lib/borders/monthlyLeaderboardPrizes';

describe('monthlyLeaderboardPrizes', () => {
  it('parses canonical prize slugs', () => {
    expect(parseMonthlyLeaderboardPrizeSlug('2026-07-gold')).toEqual({
      monthKey: '2026-07',
      tier: 'gold',
    });
    expect(parseMonthlyLeaderboardPrizeSlug('2026-06-silver')).toEqual({
      monthKey: '2026-06',
      tier: 'silver',
    });
    expect(parseMonthlyLeaderboardPrizeSlug('beta-tester-border')).toBeNull();
  });

  it('pins June art for June frames even during July on the calendar', () => {
    const juneFrame = { slug: '2026-06-gold', monthStart: '2026-06-01' };
    expect(leaderboardCollectionForFrame(juneFrame)).toBe('june-solstice');
    expect(referenceDateForLeaderboardFrame(juneFrame).getMonth()).toBe(5);

    const julyFrame = { slug: '2026-07-gold', monthStart: '2026-07-01' };
    expect(leaderboardCollectionForFrame(julyFrame)).toBe('july-independence');
    expect(referenceDateForLeaderboardFrame(julyFrame).getMonth()).toBe(6);
  });

  it('falls back to month_start when slug is missing', () => {
    expect(
      monthKeyFromLeaderboardPrizeFrame({
        slug: null,
        monthStart: '2026-06-01',
      }),
    ).toBe('2026-06');
    expect(
      leaderboardCollectionForFrame({
        slug: null,
        monthStart: '2026-06-01',
      }),
    ).toBe('june-solstice');
  });

  it('uses legacy collection for unknown future months', () => {
    const august = { slug: '2026-08-gold', monthStart: '2026-08-01' };
    expect(leaderboardCollectionForFrame(august)).toBe('legacy');
    expect(referenceDateForLeaderboardFrame(august).getMonth()).toBe(7);
  });

  it('formats award month labels without timezone drift', () => {
    expect(formatMonthlyLeaderboardAwardLabel('2026-06')).toMatch(/June 2026/);
    expect(formatMonthlyLeaderboardAwardLabel('2026-07')).toMatch(/July 2026/);
  });
});
