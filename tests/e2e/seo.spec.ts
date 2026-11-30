import { expect, test } from "@playwright/test";

const pngMagic = [137, 80, 78, 71, 13, 10, 26, 10];

test("홈 공유 이미지는 1200×630 PNG로 제공하며 OG/Twitter 메타가 일치한다", async ({ page, request }) => {
  await page.goto("/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const twitter = await page.locator('meta[name="twitter:image"]').getAttribute("content");
  expect(og).toMatch(/\/og-image\.png$/);
  expect(twitter).toBe(og);
  await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute("content", "image/png");
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");

  // The production canonical URL points at GitHub Pages; test the same path on the local preview.
  const response = await request.get(new URL(og!).pathname);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/png");
  const bytes = await response.body();
  expect([...bytes.subarray(0, 8)]).toEqual(pngMagic);
  expect(bytes.readUInt32BE(16)).toBe(1200);
  expect(bytes.readUInt32BE(20)).toBe(630);
  expect(bytes.length).toBeLessThan(600000);
});

test("게시글마다 제목에 맞는 PNG OG 이미지와 기존 SVG 주소를 함께 제공한다", async ({ page, request }) => {
  await page.goto("/blog/security/basic1/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/\/og\/security\/basic1\.png$/);
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /인증과 인가는 무엇일까/);
  await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute("content", "image/png");

  const png = await request.get(new URL(og!).pathname);
  expect(png.ok()).toBe(true);
  const bytes = await png.body();
  expect([...bytes.subarray(0, 8)]).toEqual(pngMagic);
  expect(bytes.readUInt32BE(16)).toBe(1200);
  expect(bytes.readUInt32BE(20)).toBe(630);
  expect(bytes.length).toBeLessThan(600000);

  const svg = await request.get("/og/security/basic1.svg");
  expect(svg.ok()).toBe(true);
  const svgText = await svg.text();
  expect(svgText).toContain("<svg");
  expect(svgText).not.toMatch(/#0f7285|#0a7185/i);
});
