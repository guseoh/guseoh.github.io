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

  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.goto("/blog/");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
});

test("시스템과 같은 테마로 되돌리면 저장값을 지워 다시 시스템을 따른다", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
  await page.getByRole("button", { name: "라이트 모드로 전환" }).click();
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("예전 플래너 설정은 다크 테마로 열린다", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("theme", "planner"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
