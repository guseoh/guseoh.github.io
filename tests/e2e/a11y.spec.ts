import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { KEY_ROUTES, THEMES, useTheme } from "./helpers";

for (const theme of THEMES) {
  for (const route of KEY_ROUTES) {
    test(`${theme} ${route}: 심각 이상 접근성 오류가 없다`, async ({ page }) => {
      await useTheme(page, theme);
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", "ko");
      await expect(page.locator("main")).toBeVisible();

      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      const critical = result.violations
        .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
        .map((violation) => `${violation.id}: ${violation.nodes.length}`);
      expect(critical).toEqual([]);
    });
  }
}
