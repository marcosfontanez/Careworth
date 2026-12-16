import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";

import { StudioFooter, StudioHeader } from "@/components/studio-shell.mjs";
import "../../../public/studio.css";

import { MusicChannel } from "./music-channel";
import { recentUploads } from "./uploads";

const display = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--music-display" });
const title = "PulseVerse Music | Children’s Music & Original Songs";
const description = "Sing, dance and laugh along with PulseVerse Music. Watch children’s music videos and find original songs to download for family listening.";
const image = "/music/songbirds.webp";

export const viewport: Viewport = { themeColor: "#05071c" };

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/music" },
  openGraph: {
    title, description, siteName: "PulseVerse Music", type: "website", url: "/music",
    images: [{ url: image, width: 2280, height: 1283, alt: "PulseVerse Music songbirds playing in the sunshine" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default async function MusicPage() {
  return (
    <>
      <StudioHeader section="Music" />
      <MusicChannel displayFont={display.variable} uploads={await recentUploads()} />
      <StudioFooter />
    </>
  );
}
