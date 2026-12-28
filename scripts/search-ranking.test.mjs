import assert from "node:assert/strict";
import test from "node:test";
import {
  getSearchMatchRanges, getSearchSnippet, getSearchTargetUrl, normalizeSearchText,
  parseSearchSort, scoreSearchItem, sortSearchResults
} from "../src/utils/searchRanking.ts";

const post = (overrides = {}) => ({
  title: "기술 글", description: "", category: "DB", tags: [], series: "", date: "2026-01-01",
  slug: "db/example", url: "/blog/db/example/", readingTime: "1분", bodyText: "", codeText: "", ...overrides
});
const slugs = (posts, query, sort) => sortSearchResults(posts, query, sort).map(({ post }) => post.slug);

test("normalize whitespace, case and literal punctuation; Korean substring stays searchable", () => {
  assert.equal(normalizeSearchText("  Spring\t SECURITY \n "), "spring security");
  const p = post({ bodyText: "영속성 컨텍스트는 상태를 관리한다", codeText: "em.find(Member.class); @ManyToOne C++" });
  for (const query of ["컨텍스트는", "EM.FIND", "@ManyToOne", "C++", "Member.class"])
    assert.ok(scoreSearchItem(p, query).score > 0, query);
  assert.equal(scoreSearchItem(p, "C+").score > 0, true); // substring, not a regex
  assert.equal(scoreSearchItem(p, "C***").score, 0);
});

test("all distinct terms must occur, possibly across different fields", () => {
  const p = post({ title: "JPA 엔티티", tags: ["Hibernate"], bodyText: "변경 감지는 자동 동작한다", codeText: "em.find" });
  assert.ok(scoreSearchItem(p, "Hibernate JPA em.find 변경").score > 0);
  assert.equal(scoreSearchItem(p, "JPA Elasticsearch").score, 0);
  assert.ok(scoreSearchItem(p, "JPA JPA").score > 0);
  assert.equal(scoreSearchItem(p, " \t ").score, 0);
});

test("exact then phrase title then separated title terms outrank other fields", () => {
  const posts = [
    post({ slug: "body", bodyText: "spring security", tags: ["Spring Security"], category: "Spring Security", description: "Spring Security" }),
    post({ slug: "split", title: "Spring 웹 Security" }),
    post({ slug: "partial", title: "Spring Security는 무엇일까?" }),
    post({ slug: "exact", title: "Spring Security" })
  ];
  assert.deepEqual(slugs(posts, "SPRING   SECURITY"), ["exact", "partial", "split", "body"]);
  assert.deepEqual(slugs(posts, "security spring"), ["exact", "partial", "split", "body"]); // identical title coverage ties use slug
});

test("explicit date ordering filters first; default blank search is publication date", () => {
  const posts = [
    post({ slug: "older", title: "JPA", date: "2025-01-01", updated: "2026-10-01" }),
    post({ slug: "newer", title: "JPA 엔티티", date: "2026-08-20" }),
    post({ slug: "unrelated", title: "Security", date: "2026-11-01" }),
    post({ slug: "newer-b", title: "JPA 엔티티", date: "2026-08-20" })
  ];
  assert.deepEqual(slugs(posts, "JPA"), ["older", "newer", "newer-b"]);
  assert.deepEqual(slugs(posts, "JPA", "published"), ["newer", "newer-b", "older"]);
  assert.deepEqual(slugs(posts, "JPA", "updated"), ["older", "newer", "newer-b"]);
  assert.deepEqual(slugs(posts, "", "relevance"), ["unrelated", "newer", "newer-b", "older"]);
  assert.deepEqual(slugs(posts, "", "updated"), ["unrelated", "older", "newer", "newer-b"]);
  assert.deepEqual(slugs([...posts].reverse(), "JPA", "published"), slugs(posts, "JPA", "published"));
  assert.equal(parseSearchSort("not-a-sort"), "relevance");
  assert.equal(parseSearchSort(null), "relevance");
  assert.equal(parseSearchSort("updated"), "updated");
});

test("snippets and jump URLs point to existing matches, never disjoint find phrases", () => {
  const p = post({ title: "JPA", bodyText: "서론 JPA " + "내용 ".repeat(80) + "JPA 변경 감지", codeText: "em.find(Member.class)", headings: [{ id: "flush", text: "변경 감지" }] });
  assert.equal(getSearchTargetUrl(p, "변경 감지"), p.url + "#flush");
  assert.equal(getSearchTargetUrl(p, "JPA em.find"), p.url + "?find=em.find");
  assert.equal(getSearchTargetUrl(post({ tags: ["Hibernate"] }), "Hibernate"), p.url);
  assert.equal(getSearchSnippet(p, "em.find").source, "code");
  assert.match(getSearchSnippet(p, "JPA 변경 감지").text, /JPA 변경 감지/);
  assert.match(getSearchSnippet(p, "변경 em.find").text, /변경|em\.find/);
  assert.deepEqual(scoreSearchItem(p, "변경"), scoreSearchItem({ ...p, headings: [], url: "/elsewhere/" }, "변경"));
});

test("highlight ranges cover whitespace, separate terms, and regex metacharacters", () => {
  const text = "  Spring\tSecurity, em.find, C++ and [JPA]";
  const ranges = getSearchMatchRanges(text, "Spring  Security em.find C++ [JPA]");
  assert.deepEqual(ranges.map(({ start, end }) => text.slice(start, end)), ["Spring", "Security", "em.find", "C++", "[JPA]"]);
  assert.deepEqual(getSearchMatchRanges(text, "Spring  Security").map(({ start, end }) => text.slice(start, end)), ["Spring\tSecurity"]);
  assert.deepEqual(getSearchMatchRanges(text, "(??"), []);
});
