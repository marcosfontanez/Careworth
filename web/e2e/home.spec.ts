import { expect, test } from "@playwright/test";

test("home redirects to Pulse Verse Games", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/games$/);
  await expect(page).toHaveTitle(/\bPulse Verse Games\b/);
});
