import { expect, test } from "@playwright/test";
import { releases, watchUrl } from "../src/app/music/catalog";

test("the root is the PulseVerse homepage and both sections link back", async ({ page }) => {
  const home = await page.goto("/");
  expect(home?.request().redirectedFrom()).toBeNull();
  expect(home?.status()).toBe(200);
  await expect(page).toHaveURL("/");
  await expect(page).toHaveTitle(/PulseVerse .* Entertainment Studio/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("PulseVerse");
  await expect(page.getByRole("region", { name: "About PulseVerse" })).toContainText("game development, music and animation");
  await expect(page.getByRole("link", { name: "Music downloads" })).toHaveAttribute("href", "/music#downloads");
  const main = page.getByRole("main");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Games" })).toHaveAttribute("href", "/games");
  await expect(nav.getByRole("link", { name: "Music" })).toHaveAttribute("href", "/music");
  await expect(main.locator("iframe")).toHaveCount(0);
  for (const game of ["kid-niki", "lexisphere", "magnetlings"]) {
    await expect(page.getByRole("region", { name: "Featured games" }).locator(`a[href="/games/${game}"]`)).toBeVisible();
  }
  const featuredMusic = page.getByRole("region", { name: "Featured music" });
  for (const video of releases.slice(0, 3)) {
    await expect(featuredMusic.getByRole("link").filter({ hasText: video.title })).toHaveAttribute("href", watchUrl(video));
  }
  await main.getByRole("link", { name: /PulseVerse Games/i }).click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page).toHaveTitle(/\bPulse Verse Games\b/);
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
  await main.getByRole("link", { name: /PulseVerse Music/i }).click();
  await expect(page).toHaveURL("/music");
  await expect(page.getByRole("heading", { name: "Music videos" })).toBeVisible();
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Featured games" })).toBeVisible();
});

test("narrow screens keep both destinations available with no sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const name of ["Games", "Music"]) {
    await expect(nav.getByRole("link", { name })).toBeInViewport();
  }
  await nav.getByRole("link", { name: "Music" }).click();
  await page.waitForURL("/music", { waitUntil: "load" });
  await page.getByRole("button", { name: "Menu" }).click();
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
  for (const route of ["/", "/games", "/music"]) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
