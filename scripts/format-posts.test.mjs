import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatPost } from "./format-posts.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 1. Comprehensive Obsidian & Markdown source preservation + idempotency
const input = [
  "---",
  "tags:",
  "  - JPA",
  "title: 페치 조인",
  "description: |",
  "  첫 줄",
  "",
  "  다음 줄",
  "---",
  "## 번호 없는 제목",
  "Spring Boot 3.5에서 JPA 영속성 컨텍스트는 `EntityManager`를 통해 동작한다.  ",
  "의미 있는 두 칸 강제 줄바꿈 뒤 단일 공백 끝 ",
  "",
  "",
  "",
  "* 하나",
  "  * 둘",
  "",
  "1. 첫 번째",
  "2. 두 번째",
  "",
  "### 9. 번호 있는 세부 제목",
  "",
  "내부 링크 [[영속성 컨텍스트]]와 [[jpa/persistence-context|표시 이름]], [[영속성 컨텍스트#1차 캐시]]를 보존한다[^1].",
  "",
  "![[diagram.svg]]",
  "![[diagram.svg|아키텍처 설명|350]]",
  "",
  "```image-grid",
  "columns: 2",
  "gap: 8",
  "![[a.svg|첫 도식|350]]",
  "![[b.svg|두 번째 도식|350]]",
  "```",
  "",
  "> [!NOTE] 참고",
  "> 일반 콜아웃 본문",
  "",
  "> [!more]- 상세 설명",
  "> ```java",
  ">   code  ",
  "> ```",
  "",
  "```cardlink",
  "url: https://dev.java/",
  "title: Java 공식 자료",
  "host: dev.java",
  "description: Java 개발자 문서",
  "```",
  "",
  "```mermaid",
  "flowchart LR",
  "  A[요청] --> B[응답]",
  "```",
  "",
  "```",
  "*  언어 없는 코드 블록 안은 그대로  ",
  "",
  "",
  "```",
  "",
  "인라인 수식 $O(N \\log N)$과 블록 수식:",
  "",
  "$$",
  "E = mc^2",
  "$$",
  "",
  "<!-- HTML 주석 보존 -->",
  "<details>",
  "<summary>접기</summary>",
  "",
  "세부 내용",
  "",
  "</details>",
  "",
  "###### 작은 단계",
  "본문",
  "",
  "[^1]: 각주 설명",
  ""
].join("\n");

const output = formatPost(input);
assert.ok(output.includes("tags:\n  - JPA\ntitle: 페치 조인"));
assert.ok(output.includes("description: |\n  첫 줄\n\n  다음 줄"));
assert.ok(output.includes("## 번호 없는 제목\n\nSpring Boot 3.5에서 JPA 영속성 컨텍스트는 `EntityManager`를 통해 동작한다.  \n의미 있는 두 칸 강제 줄바꿈 뒤 단일 공백 끝\n"));
assert.ok(output.includes("* 하나\n  * 둘"));
assert.ok(output.includes("1. 첫 번째\n2. 두 번째"));
assert.ok(output.includes("### 9. 번호 있는 세부 제목"));
assert.ok(output.includes("[[영속성 컨텍스트]]와 [[jpa/persistence-context|표시 이름]], [[영속성 컨텍스트#1차 캐시]]를 보존한다[^1]."));
assert.ok(output.includes("![[diagram.svg]]\n![[diagram.svg|아키텍처 설명|350]]"));
assert.ok(output.includes("```image-grid\ncolumns: 2\ngap: 8\n![[a.svg|첫 도식|350]]\n![[b.svg|두 번째 도식|350]]\n```"));
assert.ok(output.includes("> [!NOTE] 참고\n> 일반 콜아웃 본문"));
assert.ok(output.includes("> [!more]- 상세 설명\n> ```java\n>   code  \n> ```"));
assert.ok(output.includes("```cardlink\nurl: https://dev.java/\ntitle: Java 공식 자료\nhost: dev.java\ndescription: Java 개발자 문서\n```"));
assert.ok(output.includes("```mermaid\nflowchart LR\n  A[요청] --> B[응답]\n```"));
assert.ok(output.includes("```\n*  언어 없는 코드 블록 안은 그대로  \n\n\n```"));
assert.ok(output.includes("인라인 수식 $O(N \\log N)$과 블록 수식:\n\n$$\nE = mc^2\n$$"));
assert.ok(output.includes("<!-- HTML 주석 보존 -->\n<details>\n<summary>접기</summary>\n\n세부 내용\n\n</details>"));
assert.ok(output.includes("###### 작은 단계\n\n본문"));
assert.ok(output.includes("[^1]: 각주 설명\n"));
assert.equal(formatPost(output), output, "formatPost must be idempotent");

const quote = "> [!more]- 상세\n> ```java\n>   code  \n> ```\n";
assert.equal(formatPost(quote), quote);

// 2. Verify VS Code workspace conflict-prevention contract
const settings = JSON.parse(readFileSync(path.join(rootDir, ".vscode", "settings.json"), "utf8"));
const mdSettings = settings["[markdown]"];
assert.equal(mdSettings["editor.defaultFormatter"], null);
assert.equal(mdSettings["editor.formatOnSave"], false);
assert.equal(mdSettings["editor.formatOnPaste"], false);
assert.equal(mdSettings["editor.formatOnType"], false);
assert.equal(mdSettings["editor.codeActionsOnSave"]["source.fixAll"], "never");
assert.equal(mdSettings["editor.codeActionsOnSave"]["source.fixAll.markdownlint"], "never");
assert.equal(mdSettings["files.trimTrailingWhitespace"], false);
assert.equal(settings["markdown.extension.toc.updateOnSave"], false);
assert.equal(settings["markdown.extension.tableFormatter.enabled"], false);
assert.equal(settings["markdown-preview-enhanced.hideDefaultVSCodeMarkdownPreviewButtons"], false);
assert.equal(settings["pasteImage.insertPattern"], "![[${imageFilePath}]]");
assert.equal(settings["markdown.copyFiles.overwriteBehavior"], "nameIncrementally");

const extensions = JSON.parse(readFileSync(path.join(rootDir, ".vscode", "extensions.json"), "utf8"));
assert.ok(extensions.recommendations.includes("yzhang.markdown-all-in-one"));
assert.ok(extensions.recommendations.includes("bierner.markdown-mermaid"));
assert.ok(extensions.unwantedRecommendations.includes("shd101wyy.markdown-preview-enhanced"));
assert.ok(extensions.unwantedRecommendations.includes("mushan.vscode-paste-image"));

const snippets = JSON.parse(readFileSync(path.join(rootDir, ".vscode", "markdown.code-snippets"), "utf8"));
for (const key of ["Blog frontmatter", "More callout", "Callout", "Collapsible callout", "Java fence", "SQL fence", "HTTP fence", "JSON fence", "Bash fence", "PowerShell fence", "Mermaid fence", "WikiLink", "Wiki image", "Wiki image with caption and size", "Image Grid", "Card link", "Details", "Footnote definition", "References section"]) {
  assert.ok(snippets[key], `Missing snippet: ${key}`);
}

const tasks = JSON.parse(readFileSync(path.join(rootDir, ".vscode", "tasks.json"), "utf8"));
assert.ok(tasks.tasks.some((t) => t.label === "Blog: preview"));
assert.ok(tasks.tasks.some((t) => t.label === "Blog: format current post"));
assert.ok(tasks.tasks.some((t) => t.label === "Blog: content check"));
assert.ok(tasks.tasks.some((t) => t.label === "Blog: full verify"));

const prettierIgnore = readFileSync(path.join(rootDir, ".prettierignore"), "utf8");
assert.match(prettierIgnore, /\*\*\/\*\.md/);

const markdownlintRaw = readFileSync(path.join(rootDir, ".markdownlint.jsonc"), "utf8");
const markdownlint = JSON.parse(markdownlintRaw.replace(/^\s*\/\/.*$/gm, ""));
assert.equal(markdownlint.MD001, false);
assert.equal(markdownlint.MD013, false);
assert.deepEqual(markdownlint.MD024, { siblings_only: true });
assert.equal(markdownlint.MD033, false);
assert.equal(markdownlint.MD040, false);
assert.equal(markdownlint.MD041, false);
assert.equal(markdownlint.MD060, false);

console.log("[format] preservation, spacing, idempotency, and VS Code workspace contract passed.");
