/**
 * Trim-aware preview for the photo sound crop sheet.
 * Loops playback between trimStartSec and trimEndSec.
 */

type AudioPlayerLike = {
  play: () => void;
  pause: () => void;
  release: () => void;
  seekTo?: (seconds: number) => Promise<void> | void;
  currentTime?: number;
  addListener: (
    event: 'playbackStatusUpdate',
    cb: (status: { isLoaded?: boolean; playing?: boolean; currentTime?: number; duration?: number }) => void,
  ) => { remove: () => void };
};

async function loadExpoAudio(): Promise<typeof import('expo-audio') | null> {
  try {
    return await import('expo-audio');
  } catch {
    return null;
  }
}

let player: AudioPlayerLike | null = null;
let listenerSub: { remove: () => void } | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let trimStart = 0;
let trimEnd = 0;

function teardown() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  try {
    listenerSub?.remove();
  } catch {
    /* noop */
  }
  listenerSub = null;
  try {
    player?.pause();
    player?.release();
  } catch {
    /* noop */
  }
  player = null;
}

async function seekToSec(p: AudioPlayerLike, sec: number) {
  try {
    if (typeof p.seekTo === 'function') {
      await p.seekTo(sec);
      return;
    }
  } catch {
    /* fall through */
  }
  try {
    (p as { currentTime: number }).currentTime = sec;
  } catch {
    /* noop */
  }
}

function startTrimPoll(p: AudioPlayerLike) {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    try {
      const t = p.currentTime ?? 0;
      if (t >= trimEnd - 0.08) {
        void seekToSec(p, trimStart);
        p.play();
      }
    } catch {
      /* noop */
    }
  }, 120);
}

export const soundTrimPreview = {
  async stop(): Promise<void> {
    teardown();
  },

  async play(uri: string, startSec: number, endSec: number): Promise<void> {
    teardown();
    trimStart = startSec;
    trimEnd = endSec;

    const mod = await loadExpoAudio();
    if (!mod) return;

    try {
      await mod.setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
    } catch {
      /* noop */
    }

    try {
      const next = mod.createAudioPlayer({ uri: uri.trim() }, { updateInterval: 200 }) as unknown as AudioPlayerLike;
      player = next;
      listenerSub = next.addListener('playbackStatusUpdate', (status) => {
        if (!status?.isLoaded) return;
        if (status.playing === false) return;
      });
      await seekToSec(next, trimStart);
      startTrimPoll(next);
      next.play();
    } catch {
      teardown();
    }
  },

  updateTrimWindow(startSec: number, endSec: number) {
    trimStart = startSec;
    trimEnd = endSec;
  },
};
