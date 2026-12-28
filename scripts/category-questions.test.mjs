import assert from "node:assert/strict";
import test from "node:test";
import { partitionCategoryQuestions, validateCategoryQuestions } from "../src/utils/categoryQuestions.ts";

const posts = [
  { slug: "jpa/newest", categorySlug: "jpa", date: "2026-12-29" },
  { slug: "jpa/context", categorySlug: "jpa", date: "2026-08-20" },
  { slug: "jpa/mapping", categorySlug: "jpa", date: "2026-08-19" },
  { slug: "jpa/older", categorySlug: "jpa", date: "2026-08-18" },
  { slug: "security/session", categorySlug: "spring-security", date: "2026-08-05" }
];
const q = (question, postSlug) => ({ question, postSlug });
const groups = [{ categorySlug: "jpa", questions: [q("객체 관계를 어떻게 매핑할까?", "jpa/mapping"), q("엔티티 상태는?", "jpa/context")] }];

test("valid canonical, public targets in the same category", () => {
  assert.deepEqual(validateCategoryQuestions(groups, posts), []);
});

test("missing, draft, UI-only and alias targets fail rather than emit broken links", () => {
  // The published input comes from getPublishedPosts; these slugs are not in it.
  for (const slug of ["jpa/missing", "jpa/draft", "ui-preview/example", "/blog/jpa/context/"]) {
    const errors = validateCategoryQuestions([{ categorySlug: "jpa", questions: [q("질문?", slug)] }], posts);
    assert.ok(errors.some((message) => message.includes(slug)), slug);
  }
  assert.match(validateCategoryQuestions([{ categorySlug: "jpa", questions: [q("세션?", "security/session")] }], posts).join(" "), /다른 카테고리/);
});

test("duplicates, empty and malformed configurations fail", () => {
  assert.match(validateCategoryQuestions([{ categorySlug: "jpa", questions: [q("질문?", "jpa/context"), q("질문?", "jpa/context")] }], posts).join(" "), /중복 질문.*중복 질문 대상/);
  assert.match(validateCategoryQuestions([...groups, ...groups], posts).join(" "), /중복 카테고리/);
  assert.ok(validateCategoryQuestions([{ categorySlug: "jpa", questions: [] }], posts).length);
  assert.ok(validateCategoryQuestions([{ categorySlug: "jpa", questions: [q("  ", "jpa/context")] }], posts).length);
  assert.ok(validateCategoryQuestions([{ categorySlug: "future", questions: [q("질문?", "jpa/context")] }], posts).length);
  assert.ok(validateCategoryQuestions(null, posts).length);
});

test("each public post appears once; curated order and remaining newest order are independent", () => {
  const categoryPosts = posts.filter((post) => post.categorySlug === "jpa");
  const original = [...categoryPosts];
  const result = partitionCategoryQuestions(categoryPosts, groups[0].questions, (post) => post.slug);
  assert.deepEqual(result.featured.map(({ post }) => post.slug), ["jpa/mapping", "jpa/context"]);
  assert.deepEqual(result.remaining.map(({ slug }) => slug), ["jpa/newest", "jpa/older"]);
  assert.deepEqual(new Set([...result.featured.map(({ post }) => post), ...result.remaining]), new Set(categoryPosts));
  assert.deepEqual(categoryPosts, original);
});

test("uncurated categories keep the entire newest-first list; all-curated categories have no second list", () => {
  const categoryPosts = posts.filter((post) => post.categorySlug === "spring-security");
  assert.deepEqual(partitionCategoryQuestions(categoryPosts, [], (post) => post.slug), { featured: [], remaining: categoryPosts });
  assert.deepEqual(partitionCategoryQuestions(categoryPosts, [q("세션?", "security/session")], (post) => post.slug).remaining, []);
  assert.throws(() => partitionCategoryQuestions(categoryPosts, groups[0].questions, (post) => post.slug), /Invalid category question target/);
});
