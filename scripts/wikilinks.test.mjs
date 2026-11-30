import assert from "node:assert/strict";
import { unified } from "unified";
import remarkParse from "remark-parse";
import { remarkWikilinks } from "../src/plugins/remark-wikilinks.mjs";

const index = {
  posts: [
    { title: "JPA 영속성 컨텍스트: 엔티티는 어떻게 관리될까?", slug: "jpa/persistence-context", name: "persistence-context" },
    { title: "인증과 인가는 무엇일까?", slug: "security/basic1", name: "basic1" }
  ],
  images: ["/blog/jpa/diagram.png"]
};

function run(markdown, options = {}) {
  const processor = unified().use(remarkParse).use(remarkWikilinks, { index, ...options });
  const tree = processor.runSync(processor.parse(markdown), { path: "/blog/jpa/note.md", data: {} });
  return tree.children[0].children;
}

const byTitle = run("보기: [[인증과 인가는 무엇일까?]]");
assert.equal(byTitle[1].type, "link");
assert.equal(byTitle[1].url, "/blog/security/basic1/");
assert.equal(byTitle[1].children[0].value, "인증과 인가는 무엇일까?");

const withLabel = run("[[jpa/persistence-context|영속성 컨텍스트]]");
assert.equal(withLabel[0].url, "/blog/jpa/persistence-context/");
assert.equal(withLabel[0].children[0].value, "영속성 컨텍스트");

const withHeading = run("[[persistence-context#2. 1차 캐시는 왜 필요한가]]");
assert.equal(withHeading[0].url, "/blog/jpa/persistence-context/#2-1차-캐시는-왜-필요한가");

const image = run("![[diagram.png]]");
assert.equal(image[0].type, "image");
assert.equal(image[0].url, "diagram.png");

const missing = run("[[없는 글]] 뒤");
assert.equal(missing[0].type, "text");
assert.equal(missing[0].value, "없는 글");
assert.throws(() => run("[[없는 글]]", { failOnMissing: true }), /연결할 수 없는 링크/);

const code = unified().use(remarkParse).use(remarkWikilinks, { index });
const codeTree = code.runSync(code.parse("`[[인증과 인가는 무엇일까?]]`"), { path: "/blog/jpa/note.md", data: {} });
assert.equal(codeTree.children[0].children[0].type, "inlineCode", "wikilinks inside code stay literal");

console.log("[wikilinks] title, slug, file name, heading, image and missing-link handling passed.");
