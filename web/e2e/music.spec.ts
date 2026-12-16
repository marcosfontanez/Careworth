import { expect, test } from "@playwright/test";
import { channel, releases, watchUrl } from "../src/app/music/catalog";

test("the games page links to the family channel and isolates YouTube playback", async ({ page }) => {
  const home = await page.goto("/games");
  // Next dev omits the production CSP. Always require it on the managed production server.
  const policy = home?.headers()["content-security-policy"];
  if (!process.env.PLAYWRIGHT_SKIP_WEBSERVER) expect(policy).toBeTruthy();
  expect(policy ?? "").not.toContain("youtube-nocookie.com");
  const link = page.getByRole("link", { name: "Music", exact: true });
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/music") && r.request().isNavigationRequest()),
    link.click(),
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/PulseVerse Music/);
  if (policy) {
    expect(response.headers()["content-security-policy"]).toMatch(/frame-src [^;]*https:\/\/www\.youtube-nocookie\.com/);
  }
  await expect(page.getByRole("link", { name: /Subscribe to PulseVerse Music/ })).toHaveAttribute("href", channel + "?sub_confirmation=1");
  await expect(page.locator("iframe[src*='youtube']")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/Count That Crowd|Artax/i);
  const library = page.getByRole("region", { name: "Music videos" });
  await expect(library.getByRole("heading", { name: "Move That Elf!", exact: true })).toBeVisible();
  await expect(library.getByRole("heading", { name: "Santa’s Got the Hiccups!" })).toBeVisible();
  await expect(library.getByRole("heading", { name: "Tiptoe, Tiptoe… POP!" })).toBeVisible();
  for (const release of releases) {
    const card = library.getByRole("link").filter({ hasText: release.title });
    await expect(card).toHaveAttribute("href", watchUrl(release));
    await expect(card.locator("img")).toHaveAttribute("src", release.image);
    if (release.product) {
      const offer = page.locator("#downloads h3").filter({ hasText: release.title }).locator("..");
      const buy = offer.getByRole("link", { name: /Buy download/ });
      await expect(buy).toHaveAttribute("href", release.product.url);
      if (release.product.price) await expect(buy).toContainText(release.product.price);
    }
  }
});

test("playing a public song requests only its video and closing restores focus", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) => route.abort());
  await page.goto("/music");
  const song = page.getByRole("link", { name: /Move That Elf!/ });
  await song.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/keFR70Ty5hI\?/);
  await expect(dialog.getByRole("link", { name: "Open on YouTube" })).toHaveAttribute("href", "https://youtu.be/keFR70Ty5hI");
  await expect(dialog.getByRole("link", { name: /Buy download/ })).toHaveAttribute("href", "https://payhip.com/b/4Y8hN");
  await page.keyboard.press("Escape");
  await expect(page.locator("iframe[src*='youtube']")).toHaveCount(0);
  await expect(song).toBeFocused();
});

test("the mobile menu works by keyboard and stays within the phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/music");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("link", { name: "Downloads", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Music downloads" })).toBeInViewport();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
