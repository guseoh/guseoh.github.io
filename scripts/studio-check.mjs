// Machine-readable content check for Developer Publishing Studio (studio.config.json).
//
// Prints one JSON object: { protocol, posts: [{ path, url }], issues: [Issue] }
//   Issue = { file, line, rule, severity: "block" | "warn", message, fix? }
// "block" means `validate` would reject the post once it is published. The exit
// code is 0 even with issues; anything else means the check itself failed.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { buildWikilinkIndex, remarkWikilinks } from "../src/plugins/remark-wikilinks.mjs";
import { checkContent } from "./check-content.mjs";
import { findContentStyleIssues } from "./content-style-rules.mjs";
import { inspectDocumentImages } from "./document-image-usage.mjs";
import { formatPost } from "./format-posts.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(rootDir, "src", "content", "blog");
const { protocol } = JSON.parse(await readFile(path.join(rootDir, "studio.config.json"), "utf8"));
const seriesIds = new Set(JSON.parse(await readFile(path.join(rootDir, "src", "data", "series.json"), "utf8")).map((series) => series.id));

const index = buildWikilinkIndex(contentDir);
const { files, failures, warnings } = await checkContent();
const issues = [
  ...failures.map((entry) => ({ ...entry, severity: "block" })),
  ...warnings.map((entry) => ({ ...entry, severity: "warn" }))
];

for (const file of files) {
  const absolute = path.join(rootDir, file);
  const source = await readFile(absolute, "utf8");
  const lines = source.split(/\r?\n/);
  const block = (line, rule, message, extra) => issues.push({ file, line, rule, severity: "block", message, ...extra });
  const lineOf = (text) => Math.max(1, lines.findIndex((line) => line.includes(text)) + 1);

  for (const entry of findContentStyleIssues(source)) block(entry.line, entry.rule, entry.message);

  const series = readSeries(lines);
  if (series && !seriesIds.has(series.id)) {
    block(series.line, "frontmatter", `등록되지 않은 시리즈입니다: ${series.id}`);
  }

  const missingLinks = findMissingWikilinks(source, absolute);
  for (const target of missingLinks) block(lineOf(target), "wikilink", `연결할 수 없는 링크입니다: ${target}`);

  for (const error of (await inspectDocumentImages(source, absolute, rootDir)).errors) {
    const reference = error.slice(error.indexOf(": ") + 2);
    if (missingLinks.some((target) => target.includes(reference))) continue;
    block(lineOf(reference), "image-missing", `이미지를 찾을 수 없습니다: ${reference}`);
  }

  if (formatPost(source) !== source.replace(/\r\n?/g, "\n")) {
    block(1, "format", "포맷이 맞지 않습니다.", { fix: "format" });
  }
}

issues.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
const posts = index.posts.map((post) => ({ path: post.path, url: `/blog/${post.slug}/` }));
process.stdout.write(JSON.stringify({ protocol, posts, issues }) + "\n");

function findMissingWikilinks(source, file) {
  const missing = [];
  const processor = unified().use(remarkParse).use(remarkWikilinks, { index, onMissing: (targets) => missing.push(...targets) });
  try {
    processor.runSync(processor.parse(source), { path: file, data: {} });
  } catch (error) {
    // e.g. an invalid line inside an image-grid block.
    issues.push({ file: path.relative(rootDir, file).split(path.sep).join("/"), line: 1, rule: "wikilink", severity: "block", message: error.message });
  }
  return missing;
}

function readSeries(lines) {
  const end = lines.findIndex((line, position) => position > 0 && line.trim() === "---");
  const position = lines.slice(0, Math.max(end, 0)).findIndex((line) => /^series:/.test(line));
  if (position < 0) return null;
  const id = lines[position].replace(/^series:\s*/, "").replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();
  return id ? { id, line: position + 1 } : null;
}
