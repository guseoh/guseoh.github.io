import { expect, test } from "@playwright/test";
import { KEY_ROUTES, THEMES, useTheme } from "./helpers";

// Behaviour contract only: no route may overflow horizontally or lose its single h1.
// Visual values (sizes, colours, spacing) are intentionally not asserted here.
const WIDTHS = [1440, 1280, 390];

for (const theme of THEMES) {
  test(`${theme}: 주요 화면에 가로 넘침이 없고 h1이 하나다`, async ({ page }) => {
    // 27 page loads per theme; the default 30s is too tight when workers run in parallel.
    test.setTimeout(120_000);
    await useTheme(page, theme);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of KEY_ROUTES) {
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("main h1"), `${route} @${width}`).toHaveCount(1);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `${route} @${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });
}
