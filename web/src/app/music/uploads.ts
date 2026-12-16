import { channelId, releases, type Video } from "./catalog";

// This account hosted general-audience videos before the music channel launch.
const launch = Date.parse("2026-12-16T00:00:00Z");
const feed = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

const entities: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
};

// YouTube sometimes omits the UC prefix in the feed header.
function matchesChannel(xml: string) {
  const id = xml.match(/<yt:channelId>([^<]+)<\/yt:channelId>/)?.[1];
  return id === channelId || id === channelId.slice(2);
}

// A single direct product link in this video's description is unambiguous.
// Leave prices to the store unless explicitly supplied in the catalog.
function productLink(entry: string) {
  const description = entry.match(/<media:description>([^<]*)<\/media:description>/)?.[1];
  const urls = description?.match(/(?<!\S)https:\/\/payhip\.com\/b\/[a-zA-Z0-9]+(?=\s|$)/g);
  if (urls?.length === 1) return { url: urls[0] };
}

// Read only the expected plain fields in YouTube's Atom format. Derive
// thumbnail and playback URLs from the video ID, never from HTML in the feed.
export function parseUploads(xml: string): Video[] {
  if (!matchesChannel(xml.split("<entry>", 1)[0])) return [];
  const uploads = new Map<string, Video>();
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (!published || !(Date.parse(published) >= launch)) continue;
    if (!id || !title || !matchesChannel(entry) || uploads.has(id)) continue;
    uploads.set(id, {
      id,
      title: title.replace(/&(amp|lt|gt|quot|apos);/g, (_, key) => entities[key]),
      image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      product: productLink(entry),
    });
  }
  return [...uploads.values()];
}

export async function recentUploads(catalog = releases): Promise<Video[]> {
  let uploads: Video[] = [];
  try {
    const response = await fetch(feed, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(2000),
    });
    if (response.ok) uploads = parseUploads(await response.text());
  } catch {
    // Fall back to the permanent catalog during a YouTube outage.
  }

  // Keep the feed's ordering but prefer curated metadata on duplicate IDs.
  const videos = new Map(uploads.map((video) => [video.id, video]));
  for (const video of catalog) {
    videos.set(video.id, { ...videos.get(video.id), ...video });
  }
  return [...videos.values()];
}
