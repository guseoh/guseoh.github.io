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

test("Ctrl+K 빠른 검색은 한국어 부분 일치로 글을 찾고 Enter로 이동한다", async ({ page }) => {
  await page.goto("/blog/");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("searchbox", { name: "검색어", exact: true });
  await expect(input).toBeFocused();
  await input.fill("컨텍스트는");
  const first = page.getByRole("option").first();
  await expect(first).toContainText("영속성 컨텍스트");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/blog\/jpa\/persistence-context\//);
});

test("헤더 검색 버튼과 / 단축키는 빠른 검색을 열고 Esc로 닫힌다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "검색 (Ctrl+K)" }).click();
  const dialog = page.getByRole("dialog", { name: "빠른 검색" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("/");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
});

test("빠른 검색에서 이동한 검색어는 다음에 열 때 최근 검색어로 보인다", async ({ page }) => {
  await page.goto("/blog/");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("searchbox", { name: "검색어", exact: true });
  await input.fill("세션");
  await expect(page.getByRole("option").first()).toBeVisible();
  await input.press("Enter");
  await page.waitForURL(/\/blog\/security\//);
  await page.keyboard.press("Control+k");
  const chip = page.locator("[data-search-dialog-recent-list] button", { hasText: "세션" });
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(input).toHaveValue("세션");
});
