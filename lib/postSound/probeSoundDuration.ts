/** Best-effort duration probe for local or remote sound URIs (composer trim UI). */

type AudioPlayerProbe = {
  release: () => void;
  addListener: (
    event: 'playbackStatusUpdate',
    cb: (status: { isLoaded?: boolean; duration?: number }) => void,
  ) => { remove: () => void };
};

async function loadExpoAudio(): Promise<typeof import('expo-audio') | null> {
  try {
    return await import('expo-audio');
  } catch {
    return null;
  }
}

export async function probeSoundDurationSec(uri: string, timeoutMs = 8000): Promise<number | null> {
  const trimmed = uri.trim();
  if (!trimmed) return null;

  const mod = await loadExpoAudio();
  if (!mod) return null;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        sub?.remove();
      } catch {
        /* noop */
      }
      try {
        player?.release();
      } catch {
        /* noop */
      }
      resolve(value);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);
    let player: AudioPlayerProbe | null = null;
    let sub: { remove: () => void } | null = null;

    try {
      player = mod.createAudioPlayer({ uri: trimmed }, { updateInterval: 250 }) as unknown as AudioPlayerProbe;
      sub = player.addListener('playbackStatusUpdate', (status) => {
        if (!status?.isLoaded) return;
        const d = status.duration;
        if (d != null && Number.isFinite(d) && d > 0) {
          finish(d);
        }
      });
    } catch {
      finish(null);
    }
  });
}
