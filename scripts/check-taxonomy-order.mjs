import assert from "node:assert/strict";
import { normalizeTaxonomySlug } from "../src/utils/taxonomySlug.ts";
import { compareLearningOrder } from "../src/utils/postOrder.ts";
import { findCategoryTagConflict } from "./check-content.mjs";

const slugCases = [
  [" Spring Security ", "spring-security"],
  ["자료구조!!", "자료구조"],
  [" CI/CD ", "ci-cd"],
  ["AWS_EC2", "aws-ec2"],
  ["MySQL 8.0", "mysql-8-0"],
  ["---", ""]
];
for (const [input, expected] of slugCases) {
  assert.equal(normalizeTaxonomySlug(input), expected, `Taxonomy slug: ${input}`);
}

const metadata = [{ slug: "jpa", name: "JPA" }, { slug: "data-structure", name: "Data Structure", aliases: ["자료구조"] }];
assert.equal(findCategoryTagConflict("JPA", [" jPa "], metadata), " jPa ");
assert.equal(findCategoryTagConflict("JPA", ["Hibernate", "EntityManager"], metadata), undefined);
assert.equal(findCategoryTagConflict("Spring Security", ["JPA"], metadata), undefined);
assert.equal(findCategoryTagConflict("Data Structure", ["자료구조"], metadata), "자료구조");
assert.equal(findCategoryTagConflict("자료구조", ["자료구조"], metadata), "자료구조");
assert.equal(findCategoryTagConflict("Data Structure", ["data_structure"], metadata), "data_structure");
assert.equal(findCategoryTagConflict("", ["JPA"], metadata), undefined);

function mockPost(date, chapter) {
  return { data: { date: new Date(date), chapter } };
}

const firstChapter = mockPost("2024-01-01", 1);
const secondChapter = mockPost("2025-01-01", 2);
const thirdChapter = mockPost("2024-01-01", 3);
const noChapter = mockPost("2025-01-01");

assert.ok(compareLearningOrder(firstChapter, secondChapter) < 0, "chapter wins over date");
assert.ok(compareLearningOrder(secondChapter, thirdChapter) < 0, "lower chapter first");
assert.ok(compareLearningOrder(thirdChapter, noChapter) < 0, "missing chapter sorts last");
assert.ok(compareLearningOrder(mockPost("2024-02-01", 1), firstChapter) < 0, "newer date wins same chapter");

const originals = [secondChapter, noChapter, firstChapter, thirdChapter];
assert.deepEqual([...originals].sort(compareLearningOrder), [firstChapter, secondChapter, thirdChapter, noChapter]);
assert.deepEqual(originals, [secondChapter, noChapter, firstChapter, thirdChapter], "inputs unchanged");

console.log("Taxonomy slug and reading-order contracts passed.");
