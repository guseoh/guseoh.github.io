import assert from "node:assert/strict";
import { findBrokenPostLinks } from "./post-links.mjs";

const site = "https://guseoh.github.io";
const make = (slug, body, { draft = false, aliases = [], title = slug } = {}) => ({
  file: `${slug}.md`, path: `/blog/${slug}.md`, slug, aliases, draft, title,
  source: `---\ntitle: "${title}"\n# 주석\n---\n\n${body}\n`
});
const target = make("jpa/persistence-context", [
  "## 1. `flush()`는 언제 **일어날까**?", "", "## 반복", "", "## 반복", "", "```md", "## 코드 안", "```", "", '<div id="diagram"></div>', "", "## [[초안 글]]과 [링크](https://example.com)"
].join("\n"), { title: "영속성 컨텍스트", aliases: ["old/context"] });
const draft = make("jpa/draft", "## 소제목", { title: "초안 글", draft: true });

function check(body, options) {
  const posts = [target, draft, make("jpa/note", body, options)];
  const index = { posts: posts.map(({ slug, title }) => ({ slug, title, name: slug.split("/").at(-1) })), images: [] };
  return findBrokenPostLinks(posts, index, site).filter((issue) => issue.file === "jpa/note.md");
}
const lines = (body, options) => check(body, options).map(({ line, message }) => `${line} ${message}`);

// Links that work
for (const link of [
  "[글](/blog/jpa/persistence-context/)", "[글](/blog/jpa/persistence-context)", `[글](${site}/blog/jpa/persistence-context/?a=1)`, "[옛 주소](/blog/old/context/)",
  "[제목](/blog/jpa/persistence-context/#1-flush는-언제-일어날까)", "[제목](/blog/jpa/persistence-context/#%EB%B0%98%EB%B3%B5-1)", "[HTML id](/blog/jpa/persistence-context/#diagram)",
  "[제목](/blog/jpa/persistence-context/#초안-글과-링크)", "[댓글](#comments)", "[위로](#)", "[목록](/blog/)", "[목록](/blog/page/2/)", "[태그](/tags/jpa/)", "[밖](https://example.com/blog/none/#x)",
  "[[영속성 컨텍스트]]", "[[영속성 컨텍스트#반복|표시]]", "`[글](/blog/none/)`", "```md\n[글](/blog/none/)\n```", "<!-- <a href=\"/blog/none/\">글</a> -->", "[[없는 글]]", "![[없는.png]]"
]) assert.deepEqual(lines(link), [], link);

// Line 6 is the first line of the text.
assert.deepEqual(lines("[글](/blog/none/)"), ["6 없는 글로 가는 링크입니다: /blog/none/"]);
assert.deepEqual(lines("첫 줄\n[글][none]\n\n[none]: /blog/none/"), ["9 없는 글로 가는 링크입니다: /blog/none/"]);
assert.deepEqual(lines('<a class="x"\n  href="/blog/none/">글</a>'), ["6 없는 글로 가는 링크입니다: /blog/none/"]);
assert.deepEqual(lines('::link-mention{title="글" url="/blog/none/"}'), ["6 없는 글로 가는 링크입니다: /blog/none/"]);
assert.deepEqual(lines("[글](/blog/jpa/persistence-context/#없음)"), ["6 링크한 제목이 그 글에 없습니다: /blog/jpa/persistence-context/#없음"]);
assert.deepEqual(lines("[글](/blog/jpa/persistence-context/#코드-안)").length, 1);
assert.deepEqual(lines("## 있음\n\n[여기](#있음) [저기](#없음)"), ["8 링크한 제목이 이 글에 없습니다: #없음"]);
assert.deepEqual(lines("첫 줄\n[[영속성 컨텍스트#없음]]"), ["7 링크한 제목이 그 글에 없습니다: [[영속성 컨텍스트#없음]]"]);
assert.deepEqual(lines("[[초안 글]] [글](/blog/jpa/draft/)"), ["6 아직 초안인 글로 가는 링크입니다: /blog/jpa/draft/", "6 아직 초안인 글로 가는 링크입니다: [[초안 글]]"]);

// Drafts may link to each other, and their broken links are marked as such.
assert.deepEqual(lines("[[초안 글]]", { draft: true }), []);
assert.deepEqual(check("[글](/blog/none/)", { draft: true }).map((issue) => issue.draft), [true]);

console.log("[post-links] Passed for posts, headings, drafts and wikilinks.");
