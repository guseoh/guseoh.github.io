import { expect, test } from "@playwright/test";
import { ARTICLE } from "./helpers";

test("글 목록 → 상세 글 → 카테고리 → 태그로 이동할 수 있다", async ({ page }) => {
  await page.goto("/blog/");
  const firstLink = page.locator("main [data-post-slug] .post-item__title a").first();
  const title = (await firstLink.textContent())?.trim() ?? "";
  await firstLink.click();
  await expect(page.locator("main h1")).toHaveText(title);

  await page.goto(ARTICLE);
  await page.locator('main a[href="/categories/jpa/"]').first().click();
  await expect(page).toHaveURL(/\/categories\/jpa\/$/);
  await expect(page.locator("main a[href^='/blog/']").first()).toBeVisible();

  await page.goto(ARTICLE);
  await page.locator('main a[href="/tags/hibernate/"]').first().click();
  await expect(page).toHaveURL(/\/tags\/hibernate\/$/);
  await expect(page.locator("main h1")).toContainText("Hibernate");
});

test("글에 쓰인 모든 태그는 태그 페이지를 가진다", async ({ page, request }) => {
  await page.goto("/tags/");
  const hrefs = await page.locator("main a[href^='/tags/']").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(5);
  for (const href of hrefs) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
  // Category names are not repeated as tags, and empty taxonomy pages are not built.
  expect(hrefs).not.toContain("/tags/jpa/");
  expect((await request.get("/categories/os/")).status()).toBe(404);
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

test("정리된 옛 주소는 대체 페이지로 이동한다", async ({ page }) => {
  for (const [from, to] of [["/books/", "/series/"], ["/blog/archive/", "/blog/"], ["/blog/published/", "/blog/"]] as const) {
    await page.goto(from);
    await expect(page, from).toHaveURL(new RegExp(`${to}$`));
  }
});

test("시리즈 글은 시리즈 페이지에서 순서대로 보인다", async ({ page }) => {
  await page.goto("/series/");
  await page.getByRole("link", { name: "Spring Security 기초" }).first().click();
  await expect(page).toHaveURL(/\/series\/spring-security-basics\/$/);
  const seriesLinks = page.locator("main ol a[href^='/blog/']");
  await expect(seriesLinks.first()).toBeVisible();
  const hrefs = await seriesLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")));
  expect(hrefs.slice(0, 3)).toEqual([
    "/blog/security/basic1/",
    "/blog/security/basic2/",
    "/blog/security/basic3/"
  ]);
});

test("헤더의 탐색 버튼은 서랍 패널을 열고 Esc로 닫는다", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "블로그 탐색 열기" });
  const panel = page.getByRole("navigation", { name: "블로그 탐색" });
  await expect(panel).toBeHidden();
  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("searchbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("목록 보기(리스트/카드)는 선택이 저장되어 다른 목록에도 적용된다", async ({ page }) => {
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).not.toHaveAttribute("data-post-view", /./);
  await expect(page.getByRole("button", { name: "카드로 보기" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "리스트로 보기" }).click();
  await expect(root).toHaveAttribute("data-post-view", "list");
  await page.goto("/blog/");
  await expect(root).toHaveAttribute("data-post-view", "list");
  await page.getByRole("button", { name: "카드로 보기" }).click();
  await page.reload();
  await expect(root).toHaveAttribute("data-post-view", "card");
  await expect(page.getByRole("button", { name: "카드로 보기" })).toHaveAttribute("aria-pressed", "true");
});

test("홈 카테고리 칩은 해당 카테고리의 글만 보여 주고 전체 보기 링크를 바꾼다", async ({ page }) => {
  await page.goto("/");
  const chips = page.getByRole("group", { name: "카테고리로 거르기" });
  await chips.getByRole("button", { name: /^JPA/ }).click();
  const visible = page.locator("#home-latest-post-list > li:not([hidden])");
  await expect(visible).toHaveCount(2);
  for (const item of await visible.all()) await expect(item).toHaveAttribute("data-topic", "jpa");
  await expect(page.locator("[data-home-all-link]")).toHaveAttribute("href", "/categories/jpa/");
  await chips.getByRole("button", { name: /^전체/ }).click();
  await expect(visible).toHaveCount(6);
});
