import { defineConfig } from "astro/config";
import { markdownConfig } from "./src/config/markdown.mjs";
import { SITE } from "./src/config/site.ts";

export default defineConfig({
  site: SITE.siteUrl,
  // Removed pages keep working links by redirecting to their closest successor.
  redirects: {
    "/books": "/series/",
    "/blog/archive": "/blog/",
    "/blog/published": "/blog/"
  },
  markdown: markdownConfig({ failOnMissing: process.argv.includes("build") })
});
