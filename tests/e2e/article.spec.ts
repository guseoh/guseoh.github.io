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

test("시리즈 글은 상단 배너에서 순서와 목록을 보여준다", async ({ page }) => {
  await page.goto("/blog/security/basic2/");
  const banner = page.locator(".post-series-banner");
  await expect(banner.locator("summary")).toContainText("2 / 3");
  await banner.locator("summary").click();
  await expect(banner.locator("[aria-current='page']")).toHaveText("쿠키와 세션 기반 인증은 어떻게 동작할까?");
  await expect(banner.getByRole("link", { name: "인증과 인가는 무엇일까?" })).toHaveAttribute("href", "/blog/security/basic1/");
});
