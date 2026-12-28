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

test("정렬과 필터를 함께 변경하고 URL에서 복원한다", async ({ page, request }) => {
  const index = await (await request.get("/search-index.json")).json() as Array<{ slug: string; date: string; updated?: string; category: string; tags: string[] }>;
  const dates = (mode: "published" | "updated") => index.filter((post) => post.category === "Spring Security" && post.tags.includes("Authentication"))
    .sort((a, b) => Date.parse(mode === "updated" ? b.updated ?? b.date : b.date) - Date.parse(mode === "updated" ? a.updated ?? a.date : a.date)
      || Date.parse(b.date) - Date.parse(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)).map((post) => post.slug);
  await page.goto("/search/?q=Spring%20Security&category=Spring%20Security&tag=Authentication&sort=updated");
  const rows = page.locator("[data-search-list] [data-post-slug]");
  const order = () => rows.evaluateAll((items) => items.map((item) => item.getAttribute("data-post-slug")));
  await expect(rows).toHaveCount(dates("updated").length);
  expect(await order()).toEqual(dates("updated"));
  await expect(page.getByLabel("정렬", { exact: true })).toHaveValue("updated");
  await expect(rows.first().locator("time")).toContainText(/수정|작성/);
  await page.getByLabel("정렬", { exact: true }).selectOption("published");
  await expect.poll(order).toEqual(dates("published"));
  expect(new URL(page.url()).searchParams.get("sort")).toBe("published");
  await page.reload();
  await expect(rows).toHaveCount(dates("published").length);
  expect(await order()).toEqual(dates("published"));
  await expect(page.getByRole("combobox", { name: "카테고리", exact: true })).toHaveValue("Spring Security");
  await expect(page.getByRole("combobox", { name: "태그", exact: true })).toHaveValue("Authentication");
  await page.getByLabel("정렬", { exact: true }).selectOption("relevance");
  await expect.poll(() => new URL(page.url()).searchParams.has("sort")).toBe(false);
});

test("검색어 없이 기본 정렬은 최신 작성순이며 잘못된 sort는 제거된다", async ({ page, request }) => {
  const index = await (await request.get("/search-index.json")).json() as Array<{ date: string; slug: string }>;
  const expected = index.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)).map((post) => post.slug);
  await page.goto("/search/?sort=invalid");
  const rows = page.locator("[data-search-list] [data-post-slug]");
  await expect(rows).toHaveCount(expected.length);
  expect(await rows.evaluateAll((items) => items.map((item) => item.getAttribute("data-post-slug")))).toEqual(expected);
  await expect(page.getByLabel("정렬", { exact: true })).toHaveValue("relevance");
  await expect.poll(() => new URL(page.url()).searchParams.has("sort")).toBe(false);
});

test("제목과 코드에 떨어진 검색어를 찾고 실제 코드 검색 위치로 이동한다", async ({ page }) => {
  await page.goto("/search/?q=JPA%20%40ManyToOne");
  const result = page.locator('[data-post-slug="jpa/relationship-mapping"]');
  await expect(result).toBeVisible();
  await expect(result.locator("h2 mark")).toContainText("JPA");
  await expect(result.locator("[data-search-snippet-source]")).toContainText("@ManyToOne");
  const link = result.locator("h2 a");
  await expect(link).toHaveAttribute("href", /\/blog\/jpa\/relationship-mapping\/\?find=%40ManyToOne/);
  await link.click();
  await expect(page).toHaveURL(/\/blog\/jpa\/relationship-mapping\/\?find=%40ManyToOne/);
  await expect(page.locator("main h1")).toContainText("연관관계 매핑");
});

test("AND 검색은 서로 다른 문서의 토큰을 합치지 않는다", async ({ page }) => {
  await page.goto("/search/?q=Flyway%20%40ManyToOne&sort=updated");
  await expect(page.locator("[data-search-empty]")).toBeVisible();
  await expect(page.locator("[data-search-list] [data-post-slug]")).toHaveCount(0);
});

test("한글 조합 중 새 검색을 실행하지 않고 조합 종료 후 반영한다", async ({ page }) => {
  await page.goto("/search/?q=Flyway");
  const input = page.getByRole("searchbox", { name: "검색어", exact: true });
  await expect(page.locator('[data-post-slug="db/flyway/flyway"]')).toBeVisible();
  await input.dispatchEvent("compositionstart");
  await input.fill("영속성 컨텍스트");
  // Wait longer than the search debounce to catch accidental intermediate renders.
  await page.waitForTimeout(180);
  expect(new URL(page.url()).searchParams.get("q")).toBe("Flyway");
  await input.dispatchEvent("compositionend");
  await expect(page.locator('[data-post-slug="jpa/persistence-context"]')).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("영속성 컨텍스트");
});

test("빠른 검색도 다중 토큰 검색을 지원하고 관련도순 최대 6건을 유지한다", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("searchbox", { name: "검색어", exact: true });
  await input.fill("JPA @ManyToOne");
  const options = page.getByRole("option");
  await expect(options.first()).toContainText("연관관계 매핑");
  expect(await options.count()).toBeLessThanOrEqual(6);
  await input.press("Enter");
  await expect(page).toHaveURL(/\/blog\/jpa\/relationship-mapping\//);
});

test("390px 검색 화면에서 정렬 도구와 결과가 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/search/?q=Spring%20Security");
  const select = page.getByLabel("정렬", { exact: true });
  await expect(select).toBeVisible();
  await select.selectOption("updated");
  await expect(page.locator("[data-search-list] [data-post-slug]").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
