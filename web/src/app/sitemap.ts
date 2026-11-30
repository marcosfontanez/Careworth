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
  const lastModified = new Date();
  const gamePage = `${base}/games/kid-niki`;
  const media = `${base}/games/media`;
  return [
    { url: `${base}/games`, images: [`${media}/sanctuary.webp`] },
    { url: `${base}/games/lexisphere`, images: [`${media}/lexisphere.webp`] },
    { url: `${base}/games/magnetlings`, images: [`${media}/magnetlings.webp`] },
    {
      url: gamePage,
      images: [
        `${media}/journey/guard.webp`,
        `${media}/journey/death-breath.webp`,
        `${media}/journey/golden-temple.webp`,
        `${media}/journey/seven-bosses.webp`,
        `${media}/pc/silver-bell.webp`,
        `${media}/forged-shuriken.webp`,
      ],
    },
    { url: `${gamePage}/trailer`, images: [`${media}/journey/guard.webp`] },
    { url: `${gamePage}/privacy` },
    { url: `${gamePage}/support` },
    ...paths.map((path) => ({
      url: `${base}${path}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
