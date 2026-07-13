/** Stable LiveKit room name — matches DB trigger + edge `livekit-token` fallback. */
export function deriveLiveKitRoomName(
  streamId: string,
  livekitRoomName?: string | null,
): string {
  const trimmed = livekitRoomName?.trim();
  if (trimmed) return trimmed;
  const id = streamId.trim();
  if (!id) return '';
  return `pv_live_${id.replace(/-/g, '')}`;
}
