// Obsidian-compatible mechanical formatting. Preserve YAML, heading labels, code and HTML.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";

const parser = unified().use(remarkParse).use(remarkGfm);

// A marker rewrite is accepted only when the parsed Markdown structure is identical.
function semantic(tree) {
  return JSON.stringify(tree, (key, value) => key === "position" ? undefined : value);
}

function normalizeMarkers(body) {
  const tree = parser.parse(body);
  const edits = [];
  const first = {};
  function scan(node) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (node.type === "emphasis" || node.type === "strong") {
      const width = node.type === "strong" ? 2 : 1;
      const marker = body.slice(start, start + width);
      if (/^(\*{1,2}|_{1,2})$/.test(marker) && body.slice(end - width, end) === marker) {
        const preferred = first[node.type] ??= marker;
        if (marker !== preferred) {
          edits.push([start, start + width, preferred], [end - width, end, preferred]);
        }
      }
    }
    if (node.type === "list") {
      node.children.forEach((item, index) => {
        const offset = item.position.start.offset;
        const match = body.slice(offset).match(/^(?:([*+-])|(\d+)([.)]))(?=[ \t])/);
        if (!match) return;
        const original = match[0];
        const replacement = node.ordered
          ? String((node.start ?? 1) + index) + "."
          : (first.bullet ??= original);
        // Changing marker width may shift nested content. Leave such items alone.
        if (replacement !== original && replacement.length === original.length) {
          edits.push([offset, offset + original.length, replacement]);
        }
      });
    }
    for (const child of node.children ?? []) scan(child);
  }
  scan(tree);
  let candidate = body;
  for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0])) {
    candidate = candidate.slice(0, start) + replacement + candidate.slice(end);
  }
  return semantic(parser.parse(candidate)) === semantic(tree) ? candidate : body;
}

export function formatPost(source) {
  const text = source.replace(/\r\n?/g, "\n");
  const yaml = text.match(/^---\n[\s\S]*?\n---(?:\n|$)/);
  const body = normalizeMarkers(text.slice(yaml?.[0].length ?? 0));
  const tree = parser.parse(body);
  const lines = body.split("\n");
  const protectedLines = new Set();
  const before = new Set(), after = new Set();
  function visit(node, top = false) {
    const start = node.position?.start.line - 1;
    const end = node.position?.end.line - 1;
    if (["code", "html", "list", "blockquote", "definition", "footnoteDefinition"].includes(node.type)) {
      for (let i = start; i <= end; i++) protectedLines.add(i);
      return;
    }
    if (top && ["heading", "table"].includes(node.type)) {
      before.add(start);
      after.add(end);
    }
    for (const child of node.children ?? []) visit(child, node.type === "root");
  }
  visit(tree);
  const out = [];
  const blank = () => { if (out.length && out.at(-1) !== "") out.push(""); };
  for (let i = 0; i < lines.length; i++) {
    if (before.has(i)) blank();
    const line = lines[i];
    if (protectedLines.has(i)) out.push(line);
    else if (!line.trim()) blank();
    else out.push(/ {2}$/.test(line) ? line : line.trimEnd());
    if (after.has(i)) blank();
  }
  const result = out.join("\n").replace(/^\n+|\n+$/g, "");
  return (yaml ? yaml[0].trimEnd() + "\n" + (result ? "\n" : "") : "") + (result ? result + "\n" : "");
}

// CLI
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain && process.argv.includes("--stdin")) {
  // Formats an unsaved buffer: Markdown in, formatted Markdown out.
  process.stdout.write(formatPost(readFileSync(0, "utf8")));
} else if (isMain) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const blogDir = path.join(rootDir, "src", "content", "blog");
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const targets = args.filter((arg) => arg !== "--check");

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".md") && !entry.name.startsWith("_") ? [full] : [];
  });
  const resolveTarget = (target) => {
    const candidates = [target, `${target}.md`, path.join(blogDir, target), path.join(blogDir, `${target}.md`)];
    const found = candidates.map((candidate) => path.resolve(rootDir, candidate)).find((candidate) => {
      try {
        return readFileSync(candidate) && true;
      } catch {
        return false;
      }
    });
    if (!found) {
      console.error(`글을 찾을 수 없습니다: ${target}`);
      process.exit(1);
    }
    return found;
  };

  let files = targets.length > 0 ? targets.map(resolveTarget) : walk(blogDir);
  if (check && !targets.length && process.env.CONTENT_CHECK_CHANGED_FILES_FILE) {
    const selected = new Set(readFileSync(process.env.CONTENT_CHECK_CHANGED_FILES_FILE, "utf8").split(/\r?\n/));
    files = files.filter(file => selected.has(path.relative(rootDir, file).split(path.sep).join("/")));
  }
  const changed = [];
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const formatted = formatPost(source);
    // Line endings are git's job (core.autocrlf), not a formatting difference.
    if (formatted === source.replace(/\r\n?/g, "\n")) continue;
    changed.push(path.relative(rootDir, file).split(path.sep).join("/"));
    if (!check) writeFileSync(file, formatted);
  }

  if (check && changed.length > 0) {
    console.error(`[format] 포맷이 맞지 않는 글이 ${changed.length}개 있습니다. npm run format 으로 고치세요.`);
    for (const file of changed) console.error(`  ${file}`);
    process.exit(1);
  }
  console.log(check
    ? `[format] ${files.length}개 글의 포맷이 맞습니다.`
    : changed.length > 0 ? `[format] ${changed.length}개 글을 정리했습니다:\n  ${changed.join("\n  ")}` : `[format] ${files.length}개 글 모두 이미 정리되어 있습니다.`);
}
