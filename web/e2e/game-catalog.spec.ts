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
  lexisphere: ["https://play.google.com/store/apps/details?id=com.pulseverse.lexisphere"],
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
