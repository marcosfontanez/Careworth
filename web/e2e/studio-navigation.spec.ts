import { expect, test } from "@playwright/test";

const routes = [
  "/", "/games", "/music", "/games/oops-lost-and-found", "/games/kid-niki", "/games/lexisphere", "/games/magnetlings",
  "/games/kid-niki/trailer", "/games/kid-niki/arcade-nes-guide", "/games/kid-niki/support", "/games/kid-niki/privacy",
];
const destinations = [
  ["Home", "/"], ["Games", "/games"], ["Music", "/music"],
  ["Downloads", "/music#downloads"], ["About", "/#studio"],
];

for (const width of [320, 1366]) {
  test(`all entertainment pages share the same navigation and home links at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    for (const route of routes) {
      await test.step(route, async () => {
        const response = await page.goto(route);
        expect(response?.status()).toBe(200);
        const section = route === "/" ? "Home" : route === "/music" ? "Music" : "Games";
        const header = page.getByRole("banner");
        for (const area of [header, page.getByRole("contentinfo")]) {
          const links = area.getByRole("navigation").getByRole("link");
          expect(await links.evaluateAll((nodes) => nodes.map((a) =>
            [a.textContent, a.getAttribute("href")]))).toEqual(destinations);
          await expect(area.getByRole("link", { name: "PulseVerse home" })).toHaveAttribute("href", "/");
        }
        await expect(header.locator('[aria-current="page"]')).toHaveText(section);
        if (route.startsWith("/games/")) {
          await expect(page.getByRole("link", { name: "All games", exact: true })).toHaveAttribute("href", "/games");
        }
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
        const rects = await header.getByRole("link").evaluateAll((links) => links.map((a) => {
          const box = a.getBoundingClientRect();
          return box.width > 0 && box.top >= 0 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
        }));
        expect(rects).toEqual(Array(7).fill(true));
      });
    }
  });
}

test("a deep link leads back through Kid Niki and Games to the studio", async ({ page }) => {
  await page.goto("/games/kid-niki/trailer");
  const gameNav = page.getByRole("navigation", { name: "Game navigation" });
  await gameNav.getByRole("link", { name: "Kid Niki" }).click();
  await expect(page).toHaveURL("/games/kid-niki");
  await gameNav.getByRole("link", { name: "Gallery" }).click();
  await expect(page.locator("#screenshots")).toBeInViewport();
  await page.locator("#shot-trees .shot-link").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await gameNav.getByRole("link", { name: "All games" }).click();
  await expect(page).toHaveURL("/games");
  await page.getByRole("banner").getByRole("link", { name: "PulseVerse home" }).click();
  await expect(page).toHaveURL("/");
});

test("footer links work without scripting and do not hide the destination under the header", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  try {
    const footer = page.getByRole("contentinfo");
    await page.goto("/games/lexisphere");
    await footer.getByRole("link", { name: "Downloads" }).click();
    await expect(page).toHaveURL("/music#downloads");
    await expect(page.getByRole("heading", { name: "Music downloads" })).toBeInViewport();
    await footer.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL("/#studio");
    await expect(page.getByRole("heading", { name: "About PulseVerse" })).toBeInViewport();
    await footer.getByRole("link", { name: "Back to top" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  } finally {
    await page.close();
  }
});
