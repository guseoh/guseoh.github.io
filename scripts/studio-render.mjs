// Turns posts into HTML for the preview of Developer Publishing Studio (studio.config.json).
//
// Keeps running and reads one JSON object per line: { id, post, source }, where
// `post` is a path inside src/content/blog. Answers { id, html } or { id, error }.
// `<!--line:N-->` before each block names its line in `source`. Image addresses
// stay as written, relative to the post. Ends when its input closes.
import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(rootDir, "src", "content", "blog");
process.chdir(rootDir);
// Only answers may go to stdout.
console.log = console.warn;

// Studio's form reads the front matter entries from a file that Astro writes.
const changedAt = (file) => statSync(path.join(rootDir, file), { throwIfNoEntry: false })?.mtimeMs ?? 0;
if (changedAt(".astro/collections/blog.schema.json") < changedAt("src/content.config.ts")) {
  spawn(process.execPath, [path.join(rootDir, "node_modules/astro/bin/astro.mjs"), "sync"], { cwd: rootDir, stdio: "ignore", windowsHide: true }).unref();
}

const { markdownConfig } = await import("../src/config/markdown.mjs");
const { processor, ...shared } = markdownConfig({ remarkPlugins: [remarkBlockLines], rehypePlugins: [rehypeKeepImages] });
const renderer = await processor.createRenderer(shared);

for await (const line of createInterface({ input: process.stdin })) {
  if (!line) continue;
  const { id, post, source } = JSON.parse(line);
  let answer;
  try {
    // Blank lines in place of the front matter keep the line numbers.
    const text = source.replace(/^---[ \t]*\r?\n(?:[\s\S]*?\n)?---[ \t]*(?:\r?\n|$)/, (info) => info.replace(/[^\n]/g, ""));
    // A draft may hold links to posts that are not written yet.
    const { code } = await renderer.render(text, { fileURL: pathToFileURL(path.join(contentDir, post)), frontmatter: { draft: true } });
    answer = { id, html: code };
  } catch (error) {
    answer = { id, error: error.message.replace(/^Failed to parse Markdown file "[^"]*":\n/, "") };
  }
  process.stdout.write(`${JSON.stringify(answer)}\n`);
}

function remarkBlockLines() {
  return (tree) => {
    tree.children = tree.children.flatMap((node) => (node.position ? [{ type: "html", value: `<!--line:${node.position.start.line}-->` }, node] : [node]));
  };
}

/** Astro would replace local images by placeholders for its own build. */
function rehypeKeepImages() {
  return (_tree, file) => {
    Object.assign(file.data.astro, { localImagePaths: [], remoteImagePaths: [] });
  };
}
