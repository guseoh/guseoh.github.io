import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { CategoryQuestionGroup } from "../../src/utils/categoryQuestions";
import { normalizeTaxonomySlug } from "../../src/utils/taxonomySlug";

type IndexPost = { slug: string; url: string; title: string; category: string; date: string };
const questionGroups = JSON.parse(readFileSync(new URL("../../src/data/category-questions.json", import.meta.url), "utf8")) as CategoryQuestionGroup[];

test("카테고리에서 대표 질문을 선택하여 두 번의 탐색으로 실제 공개 글에 도달한다", async ({ page, request }) => {
  const index = await (await request.get("/search-index.json")).json() as IndexPost[];
  expect(questionGroups.length).toBeGreaterThanOrEqual(2);
  for (const group of questionGroups) {
    await page.goto("/categories/");
    await page.locator(`main .category-index__head[href="/categories/${group.categorySlug}/"]`).click();
    const hub = page.getByRole("region", { name: "핵심 질문" });
    await expect(hub).toBeVisible();
    const question = group.questions[0];
    const post = index.find((item) => item.slug === question.postSlug)!;
    expect(post, question.postSlug).toBeDefined();
    const link = hub.getByRole("link", { name: question.question, exact: true });
    await expect(link).toHaveAttribute("href", post.url);
    await link.click();
    await expect(page).toHaveURL(new URL(post.url, page.url()).href);
    await expect(page.locator("main h1")).toHaveText(post.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://guseoh.github.io${post.url}`);
  }
});

test("질문과 나머지 목록은 공개 글을 중복 없이 한 번씩 보여주며 빈 허브가 없다", async ({ page, request }) => {
  const index = await (await request.get("/search-index.json")).json() as IndexPost[];
  const categories = [...new Set(index.map((post) => normalizeTaxonomySlug(post.category)))];
  for (const category of categories) {
    const posts = index.filter((post) => normalizeTaxonomySlug(post.category) === category);
    const questions = questionGroups.find((group) => group.categorySlug === category)?.questions ?? [];
    const featured = questions.map((question) => question.postSlug);
    const remaining = posts.filter((post) => !featured.includes(post.slug));
    await page.goto(`/categories/${category}/`);
    await expect(page.locator("[data-category-questions]")).toHaveCount(featured.length ? 1 : 0);
    await expect(page.locator("[data-category-remaining]")).toHaveCount(remaining.length ? 1 : 0);
    const slugs = (selector: string) => page.locator(selector).evaluateAll((items) => items.map((item) => item.getAttribute("data-post-slug")));
    expect(await slugs("[data-category-questions] [data-post-slug]")).toEqual(featured);
    expect(await slugs("[data-category-remaining] [data-post-slug]")).toEqual(remaining.map((post) => post.slug));
    const all = await slugs("main [data-post-slug]");
    expect(all.length).toBe(posts.length);
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(posts.map((post) => post.slug).sort());
    for (const question of questions) {
      const post = posts.find((item) => item.slug === question.postSlug)!;
      const link = page.locator(`[data-category-questions] [data-post-slug="${post.slug}"] .post-item__title a`);
      await expect(link).toHaveText(question.question);
      await expect(link).toHaveAttribute("href", post.url);
      expect((await request.get(post.url)).status()).toBe(200);
    }
  }
  expect((await request.get("/categories/stage4-not-published/")).status()).toBe(404);
});

test("질문을 선별한 카테고리도 전체 글을 최신 작성순으로 탐색할 수 있다", async ({ page, request }) => {
  const index = await (await request.get("/search-index.json")).json() as IndexPost[];
  for (const group of questionGroups) {
    const posts = index.filter((post) => normalizeTaxonomySlug(post.category) === group.categorySlug);
    await page.goto(`/categories/${group.categorySlug}/`);
    await page.getByRole("link", { name: "전체 글 최신 작성순으로 보기" }).click();
    await expect(page.getByRole("combobox", { name: "정렬", exact: true })).toHaveValue("published");
    await expect(page.getByRole("combobox", { name: "카테고리", exact: true })).toHaveValue(posts[0].category);
    const rows = page.locator("[data-search-list] [data-post-slug]");
    await expect(rows).toHaveCount(posts.length);
    const expected = [...posts].sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    expect(await rows.evaluateAll((items) => items.map((item) => item.getAttribute("data-post-slug")))).toEqual(expected.map((post) => post.slug));
  }
});

test("질문 선택 후 기존 관련 글 및 시리즈 탐색도 계속 이용할 수 있다", async ({ page }) => {
  await page.goto("/categories/jpa/");
  await page.locator('[data-category-questions] [data-post-slug="jpa/persistence-context"] .post-item__title a').click();
  await expect(page.locator('footer a[href="/blog/jpa/relationship-mapping/"]').first()).toBeVisible();
  await page.goto("/categories/spring-security/");
  await page.locator('[data-category-questions] [data-post-slug="security/basic1"] .post-item__title a').click();
  await expect(page.getByRole("navigation", { name: "시리즈 이전 글과 다음 글" }).locator('a[href="/blog/security/basic2/"]')).toBeVisible();
  await expect(page.getByRole("navigation", { name: "시리즈 이전 글과 다음 글" }).locator('a[href="/series/spring-security-basics/"]')).toBeVisible();
});
