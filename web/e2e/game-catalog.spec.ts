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

