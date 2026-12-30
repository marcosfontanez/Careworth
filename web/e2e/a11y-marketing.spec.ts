import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const marketingPaths = [
  "/",
  "/music",
  "/games",
  "/games/oops-lost-and-found",
  "/games/lexisphere",
  "/games/magnetlings",
  "/games/kid-niki",
  "/games/kid-niki/trailer",
  "/games/kid-niki/arcade-nes-guide",
  "/games/kid-niki/support",
  "/games/kid-niki/privacy",
  "/faq",
  "/trust",
  "/privacy",
  "/features/pulse-page",
  "/features/live",
  "/contact",
  "/download",
  "/support",
  "/advertisers",
  "/web-app",
];

test.describe("Marketing accessibility", () => {
  for (const path of marketingPaths) {
    test(`no serious/critical axe violations on ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      const contentRoot =
        path.startsWith("/games")
          ? page.getByRole("main")
          : path === "/web-app"
            ? page.locator("h1").first()
            : page.locator("#main-content");
      await contentRoot.waitFor({ state: "visible" });
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      const bad = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
      expect(bad, JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))).toEqual([]);
    });
  }
});
