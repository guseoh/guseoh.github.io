import { expect, test, type Page } from "@playwright/test";
import { ARTICLE } from "./helpers";
import { readFile } from "node:fs/promises";
import { createTagSlugResolver, normalizeTaxonomySlug } from "../../src/utils/taxonomySlug";

// 글을 발행할 때마다 개수가 달라지므로, 화면이 밝힌 전체 글 수와 표시 한도로 기댓값을 정한다.
async function homeList(page: Page) {
  const limit = Number(await page.locator("#home-latest-post-list").getAttribute("data-limit"));
  const total = Number(await page.locator('[data-topic-filter=""]').getAttribute("data-count"));
  return { limit, total };
}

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
  const response = await request.get("/search-index.json");
  expect(response.ok()).toBe(true);
  const posts: { category: string; tags: string[] }[] = await response.json();
  const metadata = JSON.parse(await readFile(new URL("../../src/data/tags.json", import.meta.url), "utf8"));
  const resolveTagSlug = createTagSlugResolver(metadata);
  const expected = [...new Set(posts.flatMap((post) => post.tags.map(resolveTagSlug)).filter(Boolean).map((slug) => `/tags/${slug}/`))].sort();
  expect(expected.length).toBeGreaterThan(0);
  expect([...new Set(hrefs)].sort()).toEqual(expected);
  for (const post of posts) {
    const category = normalizeTaxonomySlug(post.category);
    expect(post.tags.map(normalizeTaxonomySlug)).not.toContain(category);
    expect(post.tags.map(resolveTagSlug)).not.toContain(category);
  }
  for (const href of hrefs) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
  // Unused taxonomy routes do not exist; a tag may be shared across categories.
  expect((await request.get("/categories/zz-test-unregistered-taxonomy/")).status()).toBe(404);
  expect((await request.get("/tags/zz-test-unregistered-taxonomy/")).status()).toBe(404);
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

test("모바일 헤더는 단일 메뉴 버튼으로 내비게이션을 열고 Esc로 닫는다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggles = page.locator("header button[aria-controls]");
  await expect(toggles).toHaveCount(1);
  const toggle = page.getByRole("button", { name: "메인 메뉴 열기" });
  const nav = page.locator("#top-nav");
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(nav).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("홈과 글 목록은 텍스트 중심 단일 리스트로 표시된다", async ({ page }) => {
  await page.goto("/");
  const { limit, total } = await homeList(page);
  expect(total).toBeGreaterThan(0);
  await expect(page.locator(".post-item:visible")).toHaveCount(Math.min(total, limit));
  await expect(page.locator(".post-item__cover")).toHaveCount(0);
  await page.goto("/blog/");
  await expect(page.locator(".post-item").first()).toBeVisible();
  await expect(page.locator(".post-item__cover")).toHaveCount(0);
});

test("홈 카테고리 칩은 해당 카테고리의 글만 보여 주고 URL에 필터 상태를 유지한다", async ({ page }) => {
  await page.goto("/");
  const chips = page.getByRole("group", { name: "카테고리로 거르기" });
  const { limit, total } = await homeList(page);
  const jpa = chips.getByRole("button", { name: /^JPA/ });
  const jpaCount = Math.min(Number(await jpa.getAttribute("data-count")), limit);
  expect(jpaCount).toBeGreaterThan(0);
  await jpa.click();
  await expect(page).toHaveURL(/\?topic=jpa$/);
  const visible = page.locator("#home-latest-post-list > li:not([hidden])");
  await expect(visible).toHaveCount(jpaCount);
  for (const item of await visible.all()) await expect(item).toHaveAttribute("data-topic", "jpa");
  await expect(page.locator("[data-home-all-link]")).toHaveAttribute("href", "/categories/jpa/");
  await page.reload();
  await expect(visible).toHaveCount(jpaCount);
  await chips.getByRole("button", { name: /^전체/ }).click();
  await expect(visible).toHaveCount(Math.min(total, limit));
});
