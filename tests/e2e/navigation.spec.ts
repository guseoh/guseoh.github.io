import { expect, test } from "@playwright/test";
import { ARTICLE } from "./helpers";

test("글 목록 → 상세 글 → 카테고리 → 태그로 이동할 수 있다", async ({ page }) => {
  await page.goto("/blog/");
  const firstLink = page.locator("main [data-post-slug] a[href^='/blog/']").first();
  const title = (await firstLink.textContent())?.trim() ?? "";
  await firstLink.click();
  await expect(page.locator("main h1")).toHaveText(title);

  await page.goto(ARTICLE);
  await page.locator('main a[href="/categories/jpa/"]').first().click();
  await expect(page).toHaveURL(/\/categories\/jpa\/$/);
  await expect(page.locator("main a[href^='/blog/']").first()).toBeVisible();

  await page.goto(ARTICLE);
  await page.locator('main a[href="/tags/jpa/"]').first().click();
  await expect(page).toHaveURL(/\/tags\/jpa\/$/);
  await expect(page.locator("main h1")).toContainText("JPA");
});

test("헤더 내비게이션의 모든 링크가 열린다", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page.locator("header a[href^='/']").evaluateAll((links) =>
    [...new Set(links.map((link) => link.getAttribute("href") ?? ""))]
  );
  expect(hrefs.length).toBeGreaterThan(2);
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test("본문 건너뛰기 링크와 검색 단축키가 동작한다", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "본문으로 건너뛰기" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(page.getByRole("searchbox", { name: "검색어", exact: true })).toBeFocused();
});

test("없는 주소는 404 안내와 홈 링크를 보여준다", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator('main a[href="/"]')).toBeVisible();
});
