import assert from "node:assert/strict";
import { dev } from "astro";
import { chromium } from "playwright";

const server = await dev({ server: { host: "127.0.0.1", port: 4331 } });
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const response = await page.goto("http://127.0.0.1:4331/blog/ui-preview/04-obsidian/");
  assert.equal(response.status(), 200);
  assert.equal(await page.locator(".obsidian-image-grid figure").count(), 2);
  assert.equal(await page.locator(".obsidian-grid-item figcaption").count(), 2);
  assert.equal(await page.locator(".obsidian-more").getAttribute("open"), null);
  await page.locator(".obsidian-more summary").click();
  assert.notEqual(await page.locator(".obsidian-more").getAttribute("open"), null);
  assert.notEqual(await page.locator(".obsidian-fold").getAttribute("open"), null);
  assert.equal(await page.locator(".link-mention").getAttribute("href"), "https://dev.java/");
  assert.equal(await page.locator('img[alt="영속성 예시"]').getAttribute("width"), "230");
  await page.locator(".post-mermaid svg").waitFor({ timeout: 30000 });
  await page.locator(".post-mermaid").scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".post-mermaid svg").isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.locator("html").evaluate(el => el.setAttribute("data-theme", "dark"));
  assert.equal(await page.locator(".post__content .astro-code").last().evaluate(el => getComputedStyle(el).backgroundColor), "rgb(30, 31, 34)");
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.OBSIDIAN_SCREENSHOT_DIR) {
    await page.screenshot({ path: process.env.OBSIDIAN_SCREENSHOT_DIR + "/mobile.png", fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: process.env.OBSIDIAN_SCREENSHOT_DIR + "/desktop.png", fullPage: true });
  }
  console.log("[obsidian:browser] image dimensions, grid, captions, folds, card, Mermaid and responsive layout passed");
} finally {
  await browser?.close();
  await server.stop();
}
