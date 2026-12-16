export const channelId = "UCemPIdqPLdhIZyy_cEQjLhQ";
export const channel = `https://www.youtube.com/channel/${channelId}`;

export type Video = {
  id: string;
  title: string;
  image: string;
  product?: { url: string; price?: string };
};

// Keep permanent releases here, newest first. Only add public videos and
// approved product listings. Purchased files stay with the store.
export const releases: Video[] = [
  { id: "keFR70Ty5hI", title: "Move That Elf!", image: "/music/elf.webp" },
];

export function watchUrl(video: Video, start = 0) {
  return `https://youtu.be/${video.id}${start ? "?t=" + start : ""}`;
}
