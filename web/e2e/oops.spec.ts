import { expect, test, type Page } from "@playwright/test";

const route = "/games/oops-lost-and-found";
const name = "OOPS! Lost and Found";

// Linux CI may lack H.264. Check the media responses and error state there.
function supportsVideo(page: Page) {
  return page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"'));
}

test.use({ launchOptions: { args: ["--mute-audio"] } });

test("catalog preview opens the private beta page and both films play on request", async ({ page }) => {
  const media: string[] = [];
  page.on("request", request => {
    if (/\.(mp4|mp3)$/.test(request.url())) media.push(request.url());
  });
  await page.goto("/games");
  const featured = page.getByRole("region", { name, exact: true });
  await expect(featured.getByRole("heading", { level: 1, name })).toBeInViewport();
  await expect(featured).toContainText("Featured game");
  await expect(featured.getByRole("link", { name: "See gameplay" })).toHaveAttribute("href", route + "#gameplay");
  await expect(page.getByRole("article")).toHaveCount(4);
  await expect(page.getByRole("link", { name: "Watch trailer", exact: true })).toHaveAttribute("href", "/games/kid-niki/trailer");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(card).toContainText(/private beta/i);
  await expect(card.getByRole("link", { name: "Explore OOPS!", exact: true })).toHaveAttribute("href", route);
  await featured.getByRole("link", { name: "Explore OOPS!", exact: true }).click();
  await expect(page).toHaveURL(route);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(page.locator('main a[href$=".exe"], main a[download]')).toHaveCount(0);
  expect(media).toEqual([]);
  for (const [label, seconds] of [["Watch the opening", 32], ["Watch gameplay", 14]] as const) {
    const link = page.getByRole("link", { name: label });
    await link.click();
    const video = page.getByRole("dialog").locator("video");
    await expect(video).toBeVisible();
    if (await supportsVideo(page)) {
      await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
      expect(await video.evaluate((el: HTMLVideoElement) => el.duration)).toBeCloseTo(seconds, 1);
    } else {
      const source = await video.evaluate((el: HTMLVideoElement) => el.src);
      const response = await page.request.get(source, { headers: { Range: "bytes=0-1023" } });
      expect(response.status()).toBe(206);
      expect((await response.body()).toString("ascii", 4, 8)).toBe("ftyp");
      await expect(page.getByRole("dialog")).toContainText("This video couldn’t load");
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(link).toBeFocused();
  }
  await page.getByRole("link", { name: "All games" }).click();
  await card.getByRole("link", { name: "See gameplay" }).click();
  await expect(page).toHaveURL(route + "#gameplay");
  await expect(page.getByRole("link", { name: "Watch gameplay" })).toBeInViewport();
});

test("five guides and four postcards work on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(route);
  const guide = page.getByRole("group", { name: "Choose a guide" });
  await page.getByRole("link", { name: "Meet Drizzle" }).click();
  await expect(page.getByRole("heading", { name: "Drizzle", exact: true })).toBeInViewport();
  await expect(guide.getByRole("button", { name: "Drizzle" })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: /Hear Drizzle/ })).toBeInViewport();
  for (const pal of ["Zip", "Lefty", "Drizzle", "Mitt", "Tick"]) {
    const button = guide.getByRole("button", { name: pal, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: pal, exact: true })).toBeVisible();
    const clip = page.waitForResponse(r => r.url().endsWith("/" + pal.toLowerCase() + ".mp3"));
    await page.getByRole("button", { name: new RegExp("Hear " + pal) }).click();
    expect((await clip).ok()).toBe(true);
  }
  const map = page.getByRole("link", { name: "Enlarge the route map" });
  await map.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toContainText("No real purchases");
  for (const position of [1, 2, 3, 4, 1]) {
    await expect(viewer).toContainText(position + " / 4");
    await expect.poll(() => viewer.locator("img").evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await page.keyboard.press("ArrowRight");
  }
  await viewer.getByRole("button", { name: "Close" }).click();
  await expect(map).toBeFocused();
  await page.getByRole("link", { name: "Watch the opening" }).click();
  if (await supportsVideo(page)) {
    await expect(viewer).toContainText("Bellwick Station. My first night");
  } else {
    const captions = await viewer.locator("track").evaluate((el: HTMLTrackElement) => el.src);
    expect(await (await page.request.get(captions)).text()).toContain("Bellwick Station. My first night");
  }
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("photos, films and guide descriptions are usable without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto(route);
    await expect(page.getByRole("link", { name: /Enlarge/ })).toHaveCount(4);
    await expect(page.locator('a[href$=".mp4"]')).toHaveCount(2);
    await expect(page.getByRole("heading", { name: "Tick", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /Hear/ })).toHaveCount(0);
  } finally {
    await page.close();
  }
});
