// The commands in studio.config.json are what Developer Publishing Studio (a
// separate repository) runs. Changing their output needs a new `protocol`.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(path.join(rootDir, "studio.config.json"), "utf8"));

assert.equal(config.protocol, 1);
assert.ok(config.publishable.includes(`${config.contentDir}/`) && config.publishable.includes(config.series));
assert.match(config.deployMeta, /^https:\/\/.+\/deploy-meta\.json$/);
for (const key of ["contentDir", "snippets", "series", "tags"]) {
  assert.ok(existsSync(path.join(rootDir, config[key])), `${key}: ${config[key]} 경로가 없습니다.`);
}

// Work on a copy so a failing test never leaves files in the real content folder.
const copy = mkdtempSync(path.join(tmpdir(), "studio-contract-"));
try {
  for (const entry of ["studio.config.json", "package.json", "scripts", "src/plugins", "src/data", "src/content"]) {
    cpSync(path.join(rootDir, entry), path.join(copy, entry), { recursive: true });
  }
  symlinkSync(path.join(rootDir, "node_modules"), path.join(copy, "node_modules"), "junction");

  const run = (name, args = [], input = "") => {
    const [, ...command] = config.commands[name];
    return spawnSync(process.execPath, [...command, ...args], { cwd: copy, input, encoding: "utf8" });
  };
  const check = () => {
    const result = run("check");
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };

  const clean = check();
  assert.equal(clean.protocol, 1);
  assert.deepEqual(clean.posts.find((post) => post.path === "jpa/persistence-context.md"),
    { path: "jpa/persistence-context.md", url: "/blog/jpa/persistence-context/" });
  assert.deepEqual(clean.issues.filter((issue) => issue.severity === "block"), [], "현재 글에 발행을 막는 문제가 있습니다.");

  const created = run("newPost", ["jpa/studio-contract", "계약 \"확인\""]);
  assert.equal(created.status, 0, created.stderr);
  assert.deepEqual(JSON.parse(created.stdout), { path: "jpa/studio-contract.md", category: "JPA" });
  const again = run("newPost", ["jpa/studio-contract", "계약"]);
  assert.equal(again.status, 1);
  assert.match(JSON.parse(again.stdout).error, /이미 있는 파일/);

  // The template's front matter has comments, which are not headings.
  assert.deepEqual(check().issues.filter((issue) => issue.file.endsWith("studio-contract.md") && issue.rule === "heading"), []);

  const post = path.join(copy, config.contentDir, "jpa/studio-contract.md");
  assert.match(readFileSync(post, "utf8"), /^title: "계약 \\"확인\\""$/m);
  writeFileSync(post, [
    "---", 'title: "계약"', 'description: "설명"', "date: 2026-13-40", "category: JPA", "tags:", "  - JPA", "series: 없는-시리즈", "---",
    "", "## 제목", "", "[[없는 글]] ![그림](missing.png) ![[missing-wiki.png]] ![](image.png)", "* 하나", "", "다음 글에서 다룬다.", "", "[글](/blog/none/)", "[제목](/blog/jpa/persistence-context/#none)", ""
  ].join("\n"));
  const found = check().issues.filter((issue) => issue.file.endsWith("studio-contract.md"));
  const summary = found.map((issue) => `${issue.line} ${issue.rule} ${issue.severity}`);
  for (const expected of ["4 frontmatter block", "8 frontmatter block", "13 wikilink block", "13 image-missing block", "13 image-alt block", "16 forward-looking block", "18 link block", "19 link block"]) {
    assert.ok(summary.includes(expected), `${expected} 항목이 없습니다: ${summary.join(", ")}`);
  }
  for (const issue of found) assert.deepEqual([typeof issue.file, typeof issue.line, typeof issue.message], ["string", "number", "string"]);

  // Problems in the published files stop `verify` before the slow build starts.
  const rejected = run("verify", [`${config.contentDir}/jpa/studio-contract.md`]);
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /\[studio-verify\] content:check failed/);

  const formatted = run("format", [], "## 제목\n본문  \n\n\n\n끝 \n");
  assert.equal(formatted.status, 0, formatted.stderr);
  assert.equal(formatted.stdout, "## 제목\n\n본문  \n\n끝\n");
} finally {
  rmSync(copy, { recursive: true, force: true });
}

console.log("[studio-contract] Passed for check, verify, format and newPost.");
