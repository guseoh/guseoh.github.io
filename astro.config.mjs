import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { rehypeExternalLinks } from "./src/plugins/rehype-external-links.mjs";
import { rehypeImageFlags } from "./src/plugins/rehype-image-flags.mjs";
import { rehypeTableScroll } from "./src/plugins/rehype-table-scroll.mjs";
import { remarkCallout } from "./src/plugins/remark-callout.mjs";
import { codeMetaShikiTransformer, remarkCodeMeta } from "./src/plugins/remark-code-meta.mjs";
import { remarkLinkMention } from "./src/plugins/remark-link-mention.mjs";
import { remarkWikilinks } from "./src/plugins/remark-wikilinks.mjs";
import { remarkTableCaptions } from "./src/plugins/remark-table-captions.mjs";
import { obsidianDarkTheme } from "./src/plugins/obsidian-dark-theme.mjs";
import { SITE } from "./src/config/site.ts";

function remarkDemoteContentH1() {
  return (tree) => {
    const visit = (node) => {
      if (!node || typeof node !== "object") return;

      if (node.type === "heading" && node.depth === 1) {
        node.depth = 2;
      }

      if (Array.isArray(node.children)) {
        node.children.forEach(visit);
      }
    };

    visit(tree);
  };
}

export default defineConfig({
  site: SITE.siteUrl,
  // Removed pages keep working links by redirecting to their closest successor.
  redirects: {
    "/books": "/series/",
    "/blog/archive": "/blog/",
    "/blog/published": "/blog/"
  },
  markdown: {
    processor: unified({
      // Korean labels for GFM footnotes ([^1]).
      remarkRehype: { footnoteLabel: "각주", footnoteBackLabel: "본문으로 돌아가기" },
      remarkPlugins: [
        // Broken [[wikilinks]] in published posts fail `npm run build` (via
        // scripts/audit-rendered-posts.mjs), only warn in dev.
        [remarkWikilinks, { failOnMissing: process.argv.includes("build") }],
        remarkDemoteContentH1,
        remarkTableCaptions,
        remarkCallout,
        remarkCodeMeta,
        [remarkLinkMention, { site: SITE.siteUrl }]
      ],
      rehypePlugins: [
        [rehypeExternalLinks, { site: SITE.siteUrl }],
        rehypeTableScroll,
        rehypeImageFlags
      ]
    }),
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["diagram", "mermaid"]
    },
    shikiConfig: {
      themes: {
        light: "github-light-high-contrast",
        dark: obsidianDarkTheme
      },
      defaultColor: false,
      transformers: [codeMetaShikiTransformer()]
    }
  }
});
