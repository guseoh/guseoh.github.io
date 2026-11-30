import assert from "node:assert/strict";
import { formatPost } from "./format-posts.mjs";

const input = [
  "---",
  "tags:",
  "  - JPA",
  "draft: true",
  "title: 페치 조인",
  "description: \"설명\"",
  "date: 2026-11-30",
  "category: JPA",
  "# 메모",
  "series: \"jpa\"",
  "---",
  "## 들어가기 전",
  "본문   ",
  "* 하나",
  "  * 둘",
  "",
  "",
  "",
  "### 세부",
  "```",
  "*  코드 안은 그대로  ",
  "```",
  "문단",
  "## 9. 정리",
  "### 공식 자료",
  "줄바꿈  ",
  "<!--",
  "* 주석 안도 그대로",
  "-->"
].join("\r\n");

const expected = [
  "---",
  "title: \"페치 조인\"",
  "description: \"설명\"",
  "date: 2026-11-30",
  "category: \"JPA\"",
  "# 메모",
  "series: \"jpa\"",
  "tags:",
  "    - JPA",
  "draft: true",
  "---",
  "",
  "## 1. 들어가기 전",
  "",
  "본문",
  "- 하나",
  "  - 둘",
  "",
  "### 1.1 세부",
  "",
  "```text",
  "*  코드 안은 그대로  ",
  "```",
  "",
  "문단",
  "",
  "## 2. 정리",
  "",
  "### 공식 자료",
  "",
  "줄바꿈  ",
  "<!--",
  "* 주석 안도 그대로",
  "-->",
  ""
].join("\n");

const output = formatPost(input);
assert.equal(output, expected);
assert.equal(formatPost(output), output, "formatting is idempotent");

// A ### before any ## keeps its text; fences inside lists get no extra blank line.
assert.equal(
  formatPost("### 0.5 머리말\n\n- 항목\n  ```java\n  int a;\n  ```\n- 다음\n"),
  "### 0.5 머리말\n\n- 항목\n  ```java\n  int a;\n  ```\n- 다음\n"
);

console.log("[format] frontmatter, heading numbers, bullets, fences, blank lines and idempotency passed.");
