import { expect, test } from "@playwright/test";

test("검색어를 입력하면 결과가 나오고 결과로 이동할 수 있다", async ({ page }) => {
  await page.goto("/search/");
  await page.getByRole("searchbox", { name: "검색어", exact: true }).fill("영속성 컨텍스트");
  const result = page.getByRole("link", { name: /^JPA 영속성 컨텍스트/ }).first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/\/blog\/jpa\/persistence-context\//);
  await expect(page.locator("main h1")).toContainText("영속성 컨텍스트");
});

test("결과가 없으면 안내를 보여준다", async ({ page }) => {
  await page.goto("/search/");
  await page.getByRole("searchbox", { name: "검색어", exact: true }).fill("zzqqxx-없는-검색어");
  await expect(page.locator("main")).toContainText(/글이 없|결과가 없/);
});
