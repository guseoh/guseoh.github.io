import assert from "node:assert/strict";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import { remarkWikilinks, parseImageGrid } from "../src/plugins/remark-wikilinks.mjs";
import { remarkCallout } from "../src/plugins/remark-callout.mjs";
import { remarkLinkMention } from "../src/plugins/remark-link-mention.mjs";
import { rehypeImageFlags } from "../src/plugins/rehype-image-flags.mjs";
import { collectWikiImageTargets } from "./image-usage.mjs";

const processor = unified().use(remarkParse).use(remarkWikilinks, {
  index: { posts: [], images: ["/blog/assets/a.svg", "/blog/assets/b.png"] }, failOnMissing: true
}).use(remarkCallout).use(remarkLinkMention).use(remarkRehype, { allowDangerousHtml: true }).use(rehypeImageFlags).use(rehypeStringify, { allowDangerousHtml: true });
const render = value => String(processor.processSync({ value, path: "/blog/note.md" }));
const markdown = "```image-grid\ncolumns: 2\n![[assets/a.svg|첫 이미지|350]]\n![[assets/b.png|200]]\n```";
const html = render(markdown);
assert.match(html, /class="obsidian-image-grid"/);
assert.match(html, /<figcaption>첫 이미지<\/figcaption>/);
assert.match(html, /width="350"/);
assert.equal((html.match(/<figcaption>/g) ?? []).length, 1);
assert.deepEqual(collectWikiImageTargets(markdown), ["assets/a.svg", "assets/b.png"]);
assert.deepEqual(collectWikiImageTargets("```text\n![[fake.png]]\n```"), []);
assert.equal(parseImageGrid("columns: 999\ngap: 999\n![[a.svg]]").columns, 6);
assert.throws(() => render("```image-grid\n![[missing.png]]\n```"), /연결할 수 없는 링크/);
assert.match(render("![[assets/a.svg|캡션|300]]"), /<figcaption[^>]*>캡션<\/figcaption>/);
assert.match(render("> [!more]- 제목\n> 본문"), /<details[^>]*>\s*<summary>제목<\/summary>/);
assert.match(render("> [!tip]+ 제목\n> 본문"), /<details[^>]*open/);
const card = render("```cardlink\nurl: https://example.com\ntitle: '<script>alert(1)</script>'\n```");
assert.match(card, /class="link-mention"/);
assert.ok(!card.includes("<script>"));
assert.ok(!render("```cardlink\nurl: javascript:alert(1)\n```").includes('href="javascript:'));
console.log("[obsidian] grid, image captions, folds, cards and unsafe metadata passed");
