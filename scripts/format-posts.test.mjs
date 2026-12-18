import assert from "node:assert/strict";
import { formatPost } from "./format-posts.mjs";
const input = [
  "---", "tags:", "  - JPA", "title: 페치 조인", "description: |", "  첫 줄", "", "  다음 줄", "---",
  "## 제목", "본문   ", "", "", "", "* 하나", "  * 둘", "", "### 9. 세부", "",
  "```", "*  코드 안은 그대로  ", "", "", "```", "", "###### 작은 단계", "본문", ""
].join("\n");
const output = formatPost(input);
assert.ok(output.includes("tags:\n  - JPA\ntitle: 페치 조인"));
assert.ok(output.includes("description: |\n  첫 줄\n\n  다음 줄"));
assert.ok(output.includes("## 제목\n\n본문"));
assert.ok(output.includes("* 하나\n  * 둘"));
assert.ok(output.includes("### 9. 세부"));
assert.ok(output.includes("```\n*  코드 안은 그대로  \n\n\n```"));
assert.ok(output.includes("###### 작은 단계\n\n본문"));
assert.equal(formatPost(output), output);
const quote = "> [!more]- 상세\n> ```java\n>   code  \n> ```\n";
assert.equal(formatPost(quote), quote);
console.log("[format] preservation, spacing and idempotency passed.");
