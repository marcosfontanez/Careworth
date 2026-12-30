import type { MetadataRoute } from "next";

import { isVercelPreviewDeployment } from "@/lib/deployment-env";
import { answerPagePath, getAnswerSlugs } from "@/lib/marketing-copy/answer-pages";
import { getPublicSiteUrl } from "@/lib/site-url";

const staticPaths = [
  "/about",
  "/advertisers",
  "/changelog",
  "/child-safety",
  "/community-guidelines",
  "/compare",
  "/contact",
  "/download",
  "/web-app",
  "/faq",
  "/features",
  "/features/circles",
  "/features/feed",
  "/features/live",
  "/features/my-pulse",
  "/features/pulse-page",
  "/for",
  "/partners",
  "/support",
  "/trust",
  "/privacy",
  "/terms",
];

const answerPaths = [
  ...getAnswerSlugs("compare").map((slug) => answerPagePath("compare", slug)),
  ...getAnswerSlugs("for").map((slug) => answerPagePath("for", slug)),
];

const paths = [...staticPaths, ...answerPaths];

export default function sitemap(): MetadataRoute.Sitemap {
  if (isVercelPreviewDeployment()) {
    return [];
  }
  const base = getPublicSiteUrl();
  const gamePage = `${base}/games/kid-niki`;
  const media = `${base}/games/media`;
  return [
    { url: `${base}/`, images: [`${base}/home/pulseverse.jpg`] },
    { url: `${base}/music`, images: [`${base}/music/songbirds.webp`] },
    { url: `${base}/games`, lastModified: "2026-12-30", images: [`${media}/oops/cover.webp`] },
    {
      url: `${base}/games/oops-lost-and-found`,
      lastModified: "2026-12-30",
      images: [`${media}/oops/cover.webp`, `${media}/oops/battle.webp`, `${media}/oops/post.webp`],
      videos: [
        {
          title: "OOPS! Lost and Found – The Missing Minute",
          description: "A talking backpack reports a missing child at Bellwick Station.",
          thumbnail_loc: `${media}/oops/opening.webp`,
          content_loc: `${media}/oops/opening.mp4`,
          duration: 32,
        },
        {
          title: "OOPS! Lost and Found – Case 01",
          description: "Link and pop stickers to win three stars against Latchling.",
          thumbnail_loc: `${media}/oops/gameplay-poster.jpg`,
          content_loc: `${media}/oops/gameplay.mp4`,
          duration: 14,
        },
      ],
    },
    { url: `${base}/games/oops-lost-and-found/privacy`, lastModified: "2026-12-30" },
    { url: `${base}/games/lexisphere`, lastModified: "2026-12-24", images: [`${media}/lexisphere.webp`] },
    { url: `${base}/games/magnetlings`, lastModified: "2026-12-24", images: [`${media}/magnetlings.webp`] },
    {
      url: gamePage,
      lastModified: "2026-12-24",
      images: [
        `${media}/journey/guard.webp`,
        `${media}/journey/death-breath.webp`,
        `${media}/journey/golden-temple.webp`,
        `${media}/journey/seven-bosses.webp`,
        `${media}/pc/silver-bell.webp`,
        `${media}/forged-shuriken.webp`,
      ],
    },
    {
      url: `${gamePage}/arcade-nes-guide`,
      lastModified: "2026-12-24",
      images: [`${media}/journey/death-breath.webp`],
    },
    {
      url: `${gamePage}/trailer`,
      lastModified: "2026-12-24",
      images: [`${media}/journey/guard.webp`],
      videos: [{
        title: "Kid Niki: Radical Journey – Android Gameplay Trailer",
        description: "Watch Niki face a tree guard, cross the cliff bridges and enter the Hidden Shrine.",
        thumbnail_loc: `${media}/journey/guard.webp`,
        content_loc: `${media}/journey/gameplay-trailer.mp4?v=forged2`,
        duration: 24,
        publication_date: "2026-11-29T20:52:23-05:00",
      }],
    },
    { url: `${gamePage}/privacy` },
    { url: `${gamePage}/support`, lastModified: "2026-12-24" },
    ...paths.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
