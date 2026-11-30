import { expect, test } from "@playwright/test";

test("처음 방문하면 시스템 색상 설정을 따른다", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await page.evaluate(() => localStorage.removeItem("theme"));
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
  }
});

test("선택한 테마는 다른 페이지와 새로고침 후에도 유지된다", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "light");

  await page.locator("#theme-toggle").click();
  const darkOption = page.getByRole("menuitemradio", { name: "다크", exact: true });
  if (await darkOption.count()) await darkOption.click();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.goto("/blog/");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
});
