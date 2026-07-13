import type { ProfileBoardShoutout } from '@/types';

/** True for official PulseVerse weekly board messages (migration 310+). */
export function isPulseBoardSystemWeekly(entry: ProfileBoardShoutout): boolean {
  return entry.entryType === 'system_weekly' || entry.source === 'pulseverse';
}

/** Safe time label — prefers “This week” when the entry matches the current ISO week. */
export function weeklyPulseBoardTimeLabel(entry: ProfileBoardShoutout): string {
  const weekStart = entry.weekStartDate?.trim();
  if (weekStart) {
    const now = new Date();
    const day = now.getUTCDay();
    const diff = day === 0 ? 6 : day - 1;
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff));
    const mondayKey = monday.toISOString().slice(0, 10);
    if (weekStart === mondayKey) return 'This week';
  }

  try {
    const created = new Date(entry.createdAt);
    if (!Number.isNaN(created.getTime())) {
      const ageMs = Date.now() - created.getTime();
      if (ageMs >= 0 && ageMs < 7 * 24 * 60 * 60 * 1000) return 'This week';
    }
  } catch {
    /* fall through */
  }

  return 'Weekly Pulse';
}
