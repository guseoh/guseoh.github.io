import { expect, test } from "@playwright/test";
import { ARTICLE, useTheme } from "./helpers";

test("목차 링크는 해당 소제목으로 이동한다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ARTICLE);
  const tocLink = page.locator('aside a[href^="#"]').nth(2);
  await expect(tocLink).toBeVisible();
  const hash = (await tocLink.getAttribute("href")) ?? "";
  await tocLink.click();
  await expect.poll(() => decodeURIComponent(new URL(page.url()).hash)).toBe(decodeURIComponent(hash));
  const heading = page.locator(`[id="${decodeURIComponent(hash.slice(1))}"]`);
  await expect.poll(() => heading.evaluate((node) => Math.round(node.getBoundingClientRect().top)))
    .toBeLessThan(200);
});

test("코드 블록 복사 버튼은 코드 전체를 클립보드에 넣는다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(ARTICLE);
  const block = page.locator(".post__content pre").first();
  const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
  const expected = normalize(await block.locator("code").innerText());
  const copy = page.getByRole("button", { name: "코드 블록 복사" }).first();
  await block.scrollIntoViewIfNeeded();
  await copy.click();
  await expect.poll(async () => normalize(await page.evaluate(() => navigator.clipboard.readText())))
    .toBe(expected);
});

test("본문 이미지 확대 보기는 Escape로 닫히고 포커스가 돌아온다", async ({ page }) => {
  await page.goto(ARTICLE);
  const opener = page.locator(".post__content img.post-lightbox-trigger").first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("다크 모드에서도 투명 도식은 본문과 확대 보기 모두 밝은 캔버스 위에 보인다", async ({ page }) => {
  await useTheme(page, "dark");
  await page.goto("/blog/security/basic2/");
  const isOpaque = (color: string) => color !== "rgba(0, 0, 0, 0)" && color !== "transparent";
  const images = page.locator(".post__content img");
  for (const image of await images.all()) {
    expect(isOpaque(await image.evaluate((node) => getComputedStyle(node).backgroundColor))).toBe(true);
  }
  const opener = page.locator(".post__content img.post-lightbox-trigger").first();
  await opener.scrollIntoViewIfNeeded();
  await opener.click();
  const zoomed = page.getByRole("dialog").locator("img");
  await expect(zoomed).toBeVisible();
  expect(isOpaque(await zoomed.evaluate((node) => getComputedStyle(node).backgroundColor))).toBe(true);
});

test("본문 이미지는 지연 로딩과 대체 텍스트를 가진다", async ({ page }) => {
  await page.goto(ARTICLE);
  const images = page.locator(".post__content img");
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("alt", /.*/);
  }
});

test("맨 위로 버튼은 키보드로 동작한다", async ({ page }) => {
  await page.goto(ARTICLE);
  await page.evaluate(() => window.scrollTo(0, Math.round(document.body.scrollHeight * 0.6)));
  const button = page.getByRole("button", { name: /맨 위로/ });
  await expect(button).toBeVisible();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(10);
});

test("좁은 화면의 시리즈 글은 상단 배너에서 순서와 목록을 보여준다", async ({ page }) => {
  // Wide screens show the same list in the docked site panel instead.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/blog/security/basic2/");
  const banner = page.locator(".post-series-banner");
  await expect(banner.locator("summary")).toContainText("2 / 3");
  await banner.locator("summary").click();
  await expect(banner.locator("[aria-current='page']")).toHaveText("쿠키와 세션 기반 인증은 어떻게 동작할까?");
  await expect(banner.getByRole("link", { name: "인증과 인가는 무엇일까?" })).toHaveAttribute("href", "/blog/security/basic1/");
});

test("넓은 화면에서 본문은 화면 정중앙에 있고 왼쪽 패널과 목차가 헤더 양 끝에 맞춰 붙는다", async ({ page }) => {
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/blog/security/basic2/");
    const box = (selector: string) => page.locator(selector).first().evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    });
    // The header spans the page area (scrollbar track excluded), so its centre
    // is the page centre on every browser and scrollbar style.
    const header = await box(".site-header__inner");
    const column = await box(".post-column");
    expect(Math.abs((column.left + column.right) / 2 - (header.left + header.right) / 2), `${width}px`).toBeLessThanOrEqual(1);
    await expect(page.locator(".site-panel--docked")).toBeVisible();
    await expect(page.locator("aside.post-toc")).toBeVisible();
    expect(Math.abs((await box(".site-panel--docked")).left - header.left), `${width}px panel`).toBeLessThanOrEqual(1);
    expect(Math.abs((await box("aside.post-toc")).right - header.right), `${width}px toc`).toBeLessThanOrEqual(1);
  }
  const panel = page.getByRole("navigation", { name: "블로그 탐색" });
  await expect(panel.locator("a[aria-current='page']").first()).toHaveText("쿠키와 세션 기반 인증은 어떻게 동작할까?");
});

test("왼쪽 패널은 다른 카테고리를 펼치고 제목·태그로 글을 걸러 낸다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/blog/security/basic2/");
  const panel = page.getByRole("navigation", { name: "블로그 탐색" });
  await panel.getByRole("button", { name: "JPA 글 목록 펼치기" }).click();
  await expect(panel.getByRole("link", { name: "JPA 연관관계 매핑: 객체 참조와 외래 키" })).toBeVisible();
  await panel.getByRole("searchbox").fill("Hibernate");
  await expect(panel.locator("[data-site-panel-result-list] a")).toHaveCount(2);
  await panel.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/\/blog\/jpa\//);
});

test("글 하단에서 이 글의 수정 내역(GitHub 커밋 기록)으로 갈 수 있다", async ({ page }) => {
  await page.goto(ARTICLE);
  await expect(page.getByRole("link", { name: "수정 내역 보기" }))
    .toHaveAttribute("href", "https://github.com/guseoh/guseoh.github.io/commits/main/src/content/blog/jpa/persistence-context.md");
});

test("각주 번호에 마우스를 올리면 각주 내용이 팝오버로 보인다", async ({ page }) => {
  await page.route("**/blog/jpa/persistence-context/", async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(
      '<div class="post__content">',
      '<div class="post__content"><p>본문<sup><a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref>1</a></sup></p>' +
      '<section data-footnotes class="footnotes"><ol><li id="user-content-fn-1"><p>팝오버로 보이는 각주 <a href="#user-content-fnref-1" data-footnote-backref>↩</a></p></li></ol></section>'
    );
    await route.fulfill({ response, body: html });
  });
  await page.goto(ARTICLE);
  await page.locator("a[data-footnote-ref]").first().hover();
  const popover = page.getByRole("tooltip");
  await expect(popover).toBeVisible();
  await expect(popover).toHaveText("팝오버로 보이는 각주");
});

test("왼쪽 패널과 목차를 접어도 본문은 화면 정중앙에 있고, 접은 상태가 유지된다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/blog/security/basic2/");
  const center = () => page.locator(".post-column").evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return Math.round((rect.left + rect.right) / 2);
  });
  const before = await center();
  await page.getByRole("button", { name: "왼쪽 패널 접기" }).click();
  await page.getByRole("button", { name: "목차 접기" }).click();
  await expect(page.locator(".site-panel--docked")).toBeHidden();
  await expect(page.locator("aside.post-toc")).toBeHidden();
  await expect(page.getByRole("button", { name: "목차 펼치기" })).toBeFocused();
  expect(await center()).toBe(before);

  await page.reload();
  await expect(page.locator(".site-panel--docked")).toBeHidden();
  const rail = page.getByRole("button", { name: "왼쪽 패널 펼치기" });
  await expect(rail).toHaveAttribute("aria-expanded", "false");
  await rail.click();
  await expect(page.locator(".site-panel--docked")).toBeVisible();
  await expect(page.getByRole("button", { name: "왼쪽 패널 접기" })).toBeFocused();
  expect(await center()).toBe(before);
});
