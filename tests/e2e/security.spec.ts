import { expect, test } from "@playwright/test";

test("모르는 참고 사이트를 렌더링해도 외부 favicon 요청이 발생하지 않는다", async ({ page }) => {
  const externalFavicons: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (/^https?:\/\//.test(url) && /\/favicon\.ico(?:\?|$)/.test(url)
      && !url.startsWith("http://127.0.0.1")) externalFavicons.push(url);
  });
  await page.route("**/blog/security/basic1/", async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const marker = '<div class="post__content">';
    if (!html.includes(marker)) throw new Error("Article content marker missing");
    const injection = '<h2>참고 자료</h2><p><a href="https://example.org/guide">Unknown reference</a>' +
      '<a href="https://docs.spring.io/spring-framework/reference/">Spring Docs</a></p>';
    await route.fulfill({ response, body: html.replace(marker, marker + injection) });
  });
  await page.goto("/blog/security/basic1/");
  const reference = page.locator(".reference-link").filter({ hasText: "Unknown reference" });
  await expect(reference).toBeVisible();
  await expect(reference.locator(".reference-link__icon--generic svg")).toHaveCount(1);
  await expect(reference.locator("img")).toHaveCount(0);
  expect(externalFavicons).toEqual([]);
});
