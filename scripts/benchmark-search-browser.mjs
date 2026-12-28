import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { chromium } from "@playwright/test";
import { sortSearchResults } from "../src/utils/searchRanking.ts";

const posts = JSON.parse(readFileSync(process.argv[2] ?? "dist/search-index.json", "utf8"));
const current = process.argv[3] ?? "http://127.0.0.1:4321";
const baseline = process.argv[4];
const median = (values) => Number([...values].sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(1));
const sources = [{ name: "current", base: current }, ...(baseline ? [{ name: "baseline", base: baseline }] : [])];
for (const { base } of sources) {
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname)) throw new Error("Use loopback previews only.");
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const results = [];
try {
  for (const { name, base } of sources) {
    for (const count of [posts.length, 100, 500]) {
      const corpus = count === posts.length ? posts : Array.from({ length: count }, (_, i) => {
        const post = posts[i % posts.length];
        return { ...post, slug: `${post.slug}-synthetic-${i}`, url: `/synthetic/${i}/`, title: `${post.title} ${i}` };
      });
      const json = JSON.stringify(corpus);
      const load = [], first = [], subsequent = [];
      for (let trial = 0; trial < 3; trial++) {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        try {
          const page = await context.newPage();
          await page.route("**/search-index.json", (route) => route.fulfill({ contentType: "application/json", body: json }));
          const settled = (query, expected) => page.waitForFunction(({ query, expected }) => {
            const list = document.querySelector("[data-search-list]");
            return list && !list.hasAttribute("aria-busy") && list.querySelectorAll("[data-post-slug]").length === expected
              && (new URL(location.href).searchParams.get("q") ?? "") === query;
          }, { query, expected });
          let start = performance.now();
          await page.goto(new URL("/search/", base).href, { waitUntil: "domcontentloaded" });
          await settled("", count);
          load.push(performance.now() - start);
          // Shared single-term queries allow a like-for-like comparison with
          // the old phrase-only ranker. Includes the existing 120ms debounce.
          for (const [query, samples] of [["JPA", first], ["EntityManager", subsequent]]) {
            const expected = sortSearchResults(corpus, query).length;
            const input = page.locator("#search-page-input");
            start = performance.now();
            await input.fill(query);
            await settled(query, expected);
            samples.push(performance.now() - start);
          }
        } finally {
          await context.close();
        }
      }
      results.push({ version: name, posts: count, trials: 3, initialRenderMedianMs: median(load), firstQueryMedianMs: median(first), subsequentQueryMedianMs: median(subsequent) });
      console.log(JSON.stringify(results.at(-1)));
    }
  }
} finally {
  await browser.close();
}
