import { afterEach, describe, expect, it, vi } from "vitest";
import { channelId, type Video } from "./catalog";
import { parseUploads, recentUploads } from "./uploads";

const id = "A1b2_c3-xyz";
const link = "https://payhip.com/b/X9Y4a";
const permanent: Video = {
  id, title: "Our song", image: "/music/sleeve.webp",
  product: { url: link, price: "$2.00" },
};

function entry(videoId = id, description = "", owner = channelId) {
  return `<entry>
    <yt:videoId>${videoId}</yt:videoId><yt:channelId>${owner}</yt:channelId>
    <title>Song &amp; Dance</title>
    <published>2026-12-16T01:00:00Z</published>
    <media:group><media:description>${description}</media:description></media:group>
  </entry>`;
}

function feed(entries: string) {
  // YouTube currently omits the UC prefix from the channel ID in the header.
  return `<feed><yt:channelId>${channelId.slice(2)}</yt:channelId>${entries}</feed>`;
}

afterEach(() => vi.unstubAllGlobals());

describe("PulseVerse Music uploads", () => {
  it("keeps legacy and undated videos off the family page", () => {
    for (const date of ["2026-12-15T04:10:28Z", "", "invalid"]) {
      expect(parseUploads(feed(entry().replace("2026-12-16T01:00:00Z", date)))).toEqual([]);
    }
  });

  it("keeps a single record per video and only its own purchase link", () => {
    const next = "D4e5_f6-abc";
    const xml = feed(entry(id, "Download\n" + link) + entry(id) + entry(next));
    expect(parseUploads(xml)).toEqual([
      { id, title: "Song & Dance", image: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg", product: { url: link } },
      { id: next, title: "Song & Dance", image: "https://i.ytimg.com/vi/" + next + "/hqdefault.jpg" },
    ]);
  });

  it("ignores foreign channels, incomplete entries and malformed IDs", () => {
    expect(parseUploads(feed(entry(id, link, "other") + entry("bad/../path")))).toEqual([]);
    expect(parseUploads(feed(entry()).replace("</entry>", ""))).toEqual([]);
    expect(parseUploads(feed(entry()).replace(channelId.slice(2), "different"))).toEqual([]);
  });

  it.each([
    "http://payhip.com/b/Test",
    "https://payhip.com/store",
    "https://payhip.com.example/b/Test",
    "https://example.org/?url=" + link,
    link + "/other",
    link + "?redirect=other",
    link + " https://payhip.com/b/More",
  ])("omits an ambiguous or indirect store link (%s)", (description) => {
    expect(parseUploads(feed(entry(id, description)))[0].product).toBeUndefined();
  });

  it("keeps curated metadata and older releases after refreshing", async () => {
    const older = { id: "B1234567890", title: "Older", image: "/cover.webp" };
    const latest = "C1234567890";
    vi.stubGlobal("fetch", async () => new Response(feed(entry(latest) + entry(id, "https://payhip.com/b/Other"))));
    const videos = await recentUploads([permanent, older]);
    expect(videos.map((video) => video.id)).toEqual([latest, id, older.id]);
    expect(videos[1]).toEqual(permanent);
  });

  it("keeps the catalog when the feed is empty, unavailable or offline", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(feed("")))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }))
      .mockRejectedValueOnce(new Error("Offline")));
    for (let n = 0; n < 3; n++) {
      expect(await recentUploads([permanent])).toEqual([permanent]);
    }
  });
});
