import { describe, expect, it } from 'vitest';
import { isPulseBoardSystemWeekly, weeklyPulseBoardTimeLabel } from '@/lib/pulseBoardSystemEntry';
import type { ProfileBoardShoutout } from '@/types';

function entry(partial: Partial<ProfileBoardShoutout>): ProfileBoardShoutout {
  return {
    id: 'e1',
    profileOwnerId: 'owner',
    authorId: null,
    body: 'Thanks for being here.',
    status: 'active',
    pinnedAt: null,
    archivedAt: null,
    createdAt: new Date().toISOString(),
    ...partial,
  };
}

describe('pulseBoardSystemEntry', () => {
  it('detects system weekly by entry_type or pulseverse source', () => {
    expect(isPulseBoardSystemWeekly(entry({ entryType: 'system_weekly' }))).toBe(true);
    expect(isPulseBoardSystemWeekly(entry({ source: 'pulseverse' }))).toBe(true);
    expect(isPulseBoardSystemWeekly(entry({ entryType: 'user', source: null }))).toBe(false);
  });

  it('returns safe time labels without crashing on missing fields', () => {
    expect(weeklyPulseBoardTimeLabel(entry({}))).toMatch(/This week|Weekly Pulse/);
    expect(
      weeklyPulseBoardTimeLabel(
        entry({ weekStartDate: null, source: null, templateId: null, createdAt: 'invalid' }),
      ),
    ).toBe('Weekly Pulse');
  });
});
