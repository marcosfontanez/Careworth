/** Minimum selected clip length for a photo-post soundtrack. */
export const POST_SOUND_TRIM_MIN_SEC = 3;

/** Default max soundtrack length on a photo post (full file can be longer). */
export const POST_SOUND_TRIM_MAX_SEC = 60;

export function normalizePostSoundTrim(
  durationSec: number,
  trimStartSec?: number,
  trimEndSec?: number,
): { trimStartSec: number; trimEndSec: number; durationSec: number } {
  const total = Math.max(durationSec, POST_SOUND_TRIM_MIN_SEC);
  let start = trimStartSec != null && Number.isFinite(trimStartSec) ? trimStartSec : 0;
  let end =
    trimEndSec != null && Number.isFinite(trimEndSec)
      ? trimEndSec
      : Math.min(total, POST_SOUND_TRIM_MAX_SEC);

  start = Math.max(0, Math.min(start, total - POST_SOUND_TRIM_MIN_SEC));
  end = Math.max(start + POST_SOUND_TRIM_MIN_SEC, Math.min(end, total));
  end = Math.min(end, start + POST_SOUND_TRIM_MAX_SEC);

  return { trimStartSec: start, trimEndSec: end, durationSec: total };
}

export function trimRangeToMs(trimStartSec: number, trimEndSec: number): {
  postSoundStartMs: number;
  postSoundDurationMs: number;
} {
  const startMs = Math.max(0, Math.round(trimStartSec * 1000));
  const durationMs = Math.max(
    POST_SOUND_TRIM_MIN_SEC * 1000,
    Math.round((trimEndSec - trimStartSec) * 1000),
  );
  return { postSoundStartMs: startMs, postSoundDurationMs: durationMs };
}

export function formatTrimRangeLabel(trimStartSec: number, trimEndSec: number): string {
  const len = Math.max(0, trimEndSec - trimStartSec);
  return `${trimStartSec.toFixed(1)}s – ${trimEndSec.toFixed(1)}s (${len.toFixed(1)}s clip)`;
}
