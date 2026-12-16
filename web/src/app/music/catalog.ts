export const channelId = "UCemPIdqPLdhIZyy_cEQjLhQ";
export const channel = `https://www.youtube.com/channel/${channelId}`;

export type Video = {
  id: string;
  title: string;
  image: string;
  time?: string;
  caption?: string;
  product?: { url: string; price?: string };
};

// Keep permanent releases here, newest first. Only add public videos and
// approved product listings. Purchased files stay with the store.
export const releases: Video[] = [
  {
    id: "PnGEKrU8ftc", title: "Tiptoe, Tiptoe… POP!", image: "/music/tiptoe.webp", time: "3:04",
    caption: "Can Santa sneak past a floor full of bubble wrap?",
    product: { url: "https://payhip.com/b/StnEJ", price: "$1.29" },
  },
  {
    id: "oFBcsTq7HbI", title: "Santa’s Got the Hiccups!", image: "/music/hiccups.webp", time: "2:53",
    caption: "Clap, stomp and wiggle to cure Santa’s hiccups.",
    product: { url: "https://payhip.com/b/Ku9jy", price: "$1.29" },
  },
  {
    id: "keFR70Ty5hI", title: "Move That Elf!", image: "/music/elf.webp", time: "3:15",
    caption: "Mom finally sits down. Where did that elf go now?",
    product: { url: "https://payhip.com/b/4Y8hN", price: "$1.29" },
  },
];

export function watchUrl(video: Video, start = 0) {
  return `https://youtu.be/${video.id}${start ? "?t=" + start : ""}`;
}
