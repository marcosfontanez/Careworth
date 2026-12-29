import { expect, test } from "@playwright/test";

const games = [
  { title: "LexiSphere", slug: "lexisphere", site: "https://lexisphere.app/" },
  { title: "Magnetlings", slug: "magnetlings", site: "https://magnetlings.com/" },
];

for (const game of games) {
  test(`${game.title} has a catalog entry and an official website`, async ({ page }) => {
    await page.goto("/games");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: game.title, exact: true }) });
    await expect(card.getByRole("link", { name: "Official website", exact: true })).toHaveAttribute("href", game.site);
    await card.getByRole("link", { name: `About ${game.title}` }).click();
    await expect(page).toHaveURL(new RegExp(`/games/${game.slug}$`));
    await expect(page.getByRole("heading", { name: game.title, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: `Visit the official ${game.title} website` })).toHaveAttribute("href", game.site);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("link", { name: `Visit the official ${game.title} website` })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}


const stores = {
  "kid-niki": ["https://apps.apple.com/app/id6840541291", "https://play.google.com/store/apps/details?id=com.marco.kidnikimobile"],
  magnetlings: ["https://apps.apple.com/app/id6846640097", "https://play.google.com/store/apps/details?id=com.magnetlings.tinkerworksdemo"],
  lexisphere: [
    "https://apps.apple.com/app/id6812798059",
    "https://play.google.com/store/apps/details?id=com.pulseverse.lexisphere",
  ],
};

test("catalog and game pages offer the same live mobile downloads", async ({ page }) => {
  await page.goto("/games");
  await expect(page.getByText("App Store release planned")).toHaveCount(0);
  for (const [slug, links] of Object.entries(stores)) {
    const card = page.locator("article").filter({ has: page.locator(`a[href="/games/${slug}"]`) });
    await expect(card).toHaveCount(1);
    for (const link of links) {
      await expect(card.locator(`a[href="${link}"]`)).toBeVisible();
    }
  }
  for (const [slug, links] of Object.entries(stores)) {
    await page.goto(`/games/${slug}`);
    const targets = await page.locator("main a").evaluateAll((nodes) =>
      nodes.map(a => a.getAttribute("href")).filter(link => /^https:\/\/(apps\.apple|play\.google)\.com/.test(link ?? "")));
    expect([...new Set(targets)].sort()).toEqual([...links].sort());
    for (const link of links) {
      await expect(page.locator(`main .actions a[href="${link}"]`).first()).toBeInViewport();
    }
  }
});

test("LexiSphere distinguishes the Windows preview from mobile downloads", async ({ page }) => {
  const pcPreview = "https://lexisphere.app/word-search-pc";
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const feature = page.getByRole("region", { name: "Featured games" }).locator('a[href="/games/lexisphere"]');
  await expect(feature).toContainText("iOS, Android & Steam preview");
  await page.goto("/games");
  const card = page.locator("article").filter({ hasText: "LexiSphere" });
  await expect(card.getByRole("link", { name: "Steam preview" })).toHaveAttribute("href", pcPreview);
  await card.getByRole("link", { name: "About LexiSphere" }).click();
  const actions = page.getByRole("group", { name: "Where to play LexiSphere" });
  const preview = actions.getByRole("link", { name: "Steam Windows preview" });
  await expect(preview).toHaveAttribute("href", pcPreview);
  for (const href of [...stores.lexisphere, pcPreview]) {
    await expect(actions.locator(`a[href="${href}"]`)).toBeInViewport();
  }
  const json = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(json ?? "{}").installUrl).toEqual(stores.lexisphere);
  await expect(page.getByRole("link", { name: "Play today’s puzzle" })).toHaveAttribute("href", "https://lexisphere.app/word-search");
});

test("LexiSphere loads gameplay on request and recovers after a failed request", async ({ page }) => {
  const clipUrl = "**/games/media/lexisphere-vines.mp4";
  await page.route(clipUrl, (route) => route.abort());
  await page.goto("/games/lexisphere");
  const clip = page.locator("video");
  await expect(clip).toHaveAttribute("preload", "none");
  await expect(clip).toHaveJSProperty("paused", true);
  if (!await clip.evaluate((video: HTMLVideoElement) => video.canPlayType('video/mp4; codecs="avc1.64001f"'))) {
    await expect(page.getByText("Gameplay still")).toBeVisible();
    await expect(clip).toHaveAttribute("poster", "/games/media/lexisphere-vines.webp");
    return;
  }
  await page.getByRole("button", { name: "Watch gameplay" }).click();
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  await page.unroute(clipUrl);
  await retry.click();
  await expect(retry).toBeHidden();
  await expect(clip).toHaveJSProperty("paused", false);
});
