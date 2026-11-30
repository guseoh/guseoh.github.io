// Post formatter: fixes the mechanical writing rules so authors don't have to.
//
//   npm run format                      format every post (src/content/blog)
//   npm run format -- jpa/fetch-join    format one post (path, with or without .md)
//   npm run format:check                list posts that need formatting (CI)
//
// What it changes
//   frontmatter  canonical key order, 4-space list indent, quoted title/description/category
//   headings     ## 1. / ### 1.1 numbering, renumbered in order
//   body         "-" bullets, code fences without a language get "text",
//                one blank line around headings and code blocks, no trailing spaces,
//                no runs of blank lines, one final newline
// Code blocks, HTML comments and the words themselves are never touched.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KEY_ORDER = [
  "title", "description", "date", "updated", "lastVerified", "category", "series", "chapter",
  "tags", "summary", "testedWith", "cover", "slug", "aliases", "commentKey", "featured", "draft"
];
const QUOTED_KEYS = new Set(["title", "description", "category"]);
const UNNUMBERED_H3 = new Set(["공식 자료", "한글 참고 링크"]);
const NUMBER_PREFIX = /^\d+(?:\.\d+)*[.)]?\s+/;

export function formatPost(source) {
  const text = source.replace(/\r\n?/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const frontmatter = match ? formatFrontmatter(match[1]) : null;
  const body = formatBody(match ? text.slice(match[0].length) : text);
  const result = frontmatter === null ? body : `---\n${frontmatter}\n---\n\n${body}`;
  return `${result.replace(/\n+$/, "")}\n`;
}

function formatFrontmatter(raw) {
  // Split into top-level entries: a "key:" line plus its indented lines and
  // any comment lines directly above it.
  const entries = [];
  let pendingComments = [];
  for (const line of raw.split("\n")) {
    if (line.trim() === "") continue;
    if (/^#/.test(line)) {
      pendingComments.push(line);
      continue;
    }
    const key = line.match(/^([A-Za-z][\w-]*):/)?.[1];
    if (key) {
      entries.push({ key, lines: [...pendingComments, normalizeScalar(key, line)], nested: [] });
      pendingComments = [];
    } else if (entries.length > 0) {
      entries.at(-1).nested.push(line.trimEnd());
    }
  }
  for (const entry of entries) entry.lines.push(...reindent(entry.nested));
  const rank = (key) => {
    const index = KEY_ORDER.indexOf(key);
    return index < 0 ? KEY_ORDER.length : index;
  };
  const ordered = entries
    .map((entry, position) => ({ ...entry, position }))
    .sort((a, b) => rank(a.key) - rank(b.key) || a.position - b.position);
  return [...ordered.flatMap((entry) => entry.lines), ...pendingComments].join("\n");
}

function normalizeScalar(key, line) {
  if (!QUOTED_KEYS.has(key)) return line.trimEnd();
  const value = line.slice(key.length + 1).trim();
  if (value === "" || /^["'|>]/.test(value)) return line.trimEnd();
  return `${key}: ${JSON.stringify(value)}`;
}

// Nested lines (list items, map entries) start at 4 spaces; deeper levels keep
// their relative indentation.
function reindent(lines) {
  if (lines.length === 0) return lines;
  const base = Math.min(...lines.map((line) => line.match(/^ */)[0].length));
  return lines.map((line) => `    ${line.slice(base)}`);
}

function formatBody(body) {
  const out = [];
  let fence = null;
  let inComment = false;
  let h2 = 0;
  let h3 = 0;

  const pushBlank = () => {
    if (out.length > 0 && out.at(-1) !== "") out.push("");
  };

  for (const original of body.split("\n")) {
    if (fence) {
      out.push(original);
      if (new RegExp(`^\\s*${fence.char}{${fence.length},}\\s*$`).test(original)) {
        // Only top-level code blocks get a blank line after; inside a list
        // that would turn a tight list into a loose one.
        if (fence.indent === "") out.push("");
        fence = null;
      }
      continue;
    }

    if (inComment) {
      out.push(original);
      if (original.includes("-->")) inComment = false;
      continue;
    }

    let line = /\S {2}$/.test(original) ? original : original.trimEnd();

    if (/^\s*<!--/.test(line) && !line.includes("-->")) {
      inComment = true;
      out.push(line);
      continue;
    }

    const fenceMatch = line.match(/^(\s*)(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const [, indent, marker, info] = fenceMatch;
      fence = { char: marker[0] === "`" ? "`" : "~", length: marker.length, indent };
      if (indent === "") pushBlank();
      out.push(`${indent}${marker}${info.trim() === "" ? "text" : info.trim()}`);
      continue;
    }

    const heading = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (heading) {
      const depth = heading[1].length;
      const title = heading[2].replace(NUMBER_PREFIX, "").trim();
      const wasNumbered = NUMBER_PREFIX.test(heading[2]);
      let number = "";
      if (depth === 3 && h2 === 0) {
        // A ### before any ## has no parent number: leave it as written.
        pushBlank();
        out.push(line.trimEnd());
        out.push("");
        continue;
      }
      if (depth === 2) {
        h2 += 1;
        h3 = 0;
        number = `${h2}.`;
      } else if (h2 > 0 && !(UNNUMBERED_H3.has(title) && !wasNumbered)) {
        h3 += 1;
        number = `${h2}.${h3}`;
      }
      pushBlank();
      out.push(number ? `${heading[1]} ${number} ${title}` : `${heading[1]} ${title}`);
      out.push("");
      continue;
    }

    line = line.replace(/^(\s*)\*(\s+)(?=\S)/, "$1-$2");

    if (line === "") {
      pushBlank();
      continue;
    }
    out.push(line);
  }

  while (out[0] === "") out.shift();
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

// CLI
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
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

  const files = targets.length > 0 ? targets.map(resolveTarget) : walk(blogDir);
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
