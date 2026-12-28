// How posts become HTML. The site (astro.config.mjs) and the preview of
// Developer Publishing Studio (scripts/studio-render.mjs) share it.
import { unified } from "@astrojs/markdown-remark";
import { rehypeExternalLinks } from "../plugins/rehype-external-links.mjs";
import { rehypeImageFlags } from "../plugins/rehype-image-flags.mjs";
import { rehypeTableScroll } from "../plugins/rehype-table-scroll.mjs";
import { remarkCallout } from "../plugins/remark-callout.mjs";
import { codeMetaShikiTransformer, remarkCodeMeta } from "../plugins/remark-code-meta.mjs";
import { remarkLinkMention } from "../plugins/remark-link-mention.mjs";
import { remarkWikilinks } from "../plugins/remark-wikilinks.mjs";
import { remarkTableCaptions } from "../plugins/remark-table-captions.mjs";
import { obsidianDarkTheme } from "../plugins/obsidian-dark-theme.mjs";
import { SITE } from "./site.ts";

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

/** `remarkPlugins` and `rehypePlugins` run after the blog's own. */
export function markdownConfig({ failOnMissing = false, remarkPlugins = [], rehypePlugins = [] } = {}) {
  return {
    processor: unified({
      // Korean labels for GFM footnotes ([^1]).
      remarkRehype: { footnoteLabel: "각주", footnoteBackLabel: "본문으로 돌아가기" },
      remarkPlugins: [
        // Broken [[wikilinks]] in published posts fail `npm run build` (via
        // scripts/audit-rendered-posts.mjs), only warn in dev.
        [remarkWikilinks, { failOnMissing }],
        remarkDemoteContentH1,
        remarkTableCaptions,
        remarkCallout,
        remarkCodeMeta,
        [remarkLinkMention, { site: SITE.siteUrl }],
        ...remarkPlugins
      ],
      rehypePlugins: [
        [rehypeExternalLinks, { site: SITE.siteUrl }],
        rehypeTableScroll,
        rehypeImageFlags,
        ...rehypePlugins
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
  };
}
