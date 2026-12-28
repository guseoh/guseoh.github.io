// Obsidian-style links in posts:
//   [[제목]]  [[jpa/persistence-context]]  [[persistence-context|표시 이름]]
//   [[제목#소제목]]  → internal links to /blog/<slug>/(#heading)
//   ![[image.png]]   → a normal Markdown image (same folder, or a unique file
//                      name anywhere under src/content/blog)
// Targets match a post title, its URL slug, or its file name. Unresolved links
// stay as plain text with a warning while writing; a production build throws
// for published posts. Astro only logs that error, so scripts/audit-rendered-posts.mjs
// turns the resulting empty page into a failed `npm run build`.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { visit } from "unist-util-visit";

export const WIKILINK = /(!?)\[\[([^\]|#]+?)(#[^\]|]+?)?(?:\|([^\]]+?))?\]\]/g;
const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

// Same URL rule as generateId in src/content.config.ts.
function pathSlug(relativePath) {
  return relativePath.replace(/\.md$/i, "").split(/[\\/]/).map((part) => part.toLowerCase().replace(/\s+/g, "-")).join("/");
}

/** Index of posts and images under the content root (exported for tests). */
export function buildWikilinkIndex(contentRoot) {
  const files = walk(contentRoot);
  const posts = files
    .filter((file) => file.endsWith(".md") && !path.basename(file).startsWith("_"))
    .map((file) => {
      const source = readFileSync(file, "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
      const value = (key) => frontmatter.match(new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)["']?\\s*$`, "m"))?.[1]?.trim();
      const relative = path.relative(contentRoot, file);
      return {
        title: value("title") ?? "",
        slug: (value("slug") ?? pathSlug(relative)).replace(/^\/+|\/+$/g, ""),
        name: path.basename(file, ".md").toLowerCase(),
        path: relative.split(path.sep).join("/")
      };
    });
  const images = files.filter((file) => IMAGE_EXTENSIONS.test(file));
  return { posts, images };
}

export function resolvePost(index, target) {
  const key = target.trim().replace(/\.md$/i, "").toLowerCase();
  const byTitle = index.posts.filter((post) => post.title.toLowerCase() === key);
  if (byTitle.length === 1) return byTitle[0];
  const bySlug = index.posts.find((post) => post.slug === key.replace(/^\/?blog\//, "").replace(/^\/+|\/+$/g, ""));
  if (bySlug) return bySlug;
  const byName = index.posts.filter((post) => post.name === key);
  return byName.length === 1 ? byName[0] : undefined;
}

export function resolveImage(index, target, noteDirectory) {
  const name = target.trim().replace(/\\/g, "/");
  const local = index.images.find((file) => path.resolve(noteDirectory, name) === path.resolve(file));
  if (local) return name.replace(/\\/g, "/");
  const matches = index.images.filter((file) => name.includes("/") ? file.split(path.sep).join("/").endsWith("/" + name) : path.basename(file) === name);
  if (matches.length !== 1 || !noteDirectory) return undefined;
  return path.relative(noteDirectory, matches[0]).replace(/\\/g, "/");
}

export function parseImageGrid(source) {
  let columns = 3, gap = 4;
  const images = [];
  for (const line of source.split(/\r?\n/).map(line => line.trim()).filter(Boolean)) {
    const option = line.match(/^(columns|gap):\s*(\d+)$/);
    if (option) {
      if (option[1] === "columns") columns = Math.max(1, Math.min(6, Number(option[2])));
      else gap = Math.min(48, Number(option[2]));
      continue;
    }
    const entry = line.match(/^!\[\[([^\]]+)\]\]$/);
    if (!entry) throw new Error("Invalid image-grid line: " + line);
    const [target, ...args] = entry[1].split("|").map(part => part.trim());
    const width = /^\d{1,4}$/.test(args.at(-1) ?? "") ? Number(args.pop()) : undefined;
    if (!target || args.length > 1) throw new Error("Invalid image-grid entry: " + line);
    images.push({ target, caption: args[0] ?? "", width });
  }
  return { columns, gap, images };
}

export function remarkWikilinks(options = {}) {
  const contentRoot = options.contentRoot ?? path.resolve("src/content/blog");
  let index = options.index;

  return (tree, file) => {
    let hasWikilink = false;
    visit(tree, "text", (node) => { if (node.value.includes("[[")) hasWikilink = true; });
    visit(tree, "code", node => { if (node.lang === "image-grid") hasWikilink = true; });
    if (!hasWikilink) return;
    // Rebuilt per file that uses wikilinks, so new posts show up in the dev server.
    index = options.index ?? buildWikilinkIndex(contentRoot);
    const noteDirectory = file?.path ? path.dirname(file.path) : "";
    const isDraft = file?.data?.astro?.frontmatter?.draft === true;
    const unresolved = [];

    visit(tree, "code", (node, position, parent) => {
      if (node.lang !== "image-grid" || !parent || position === undefined) return;
      const { columns, gap, images } = parseImageGrid(node.value);
      const figures = images.map(({ target, caption, width }) => {
        const url = resolveImage(index, target, noteDirectory);
        if (!url) {
          unresolved.push(target);
          return { type: "paragraph", children: [{ type: "text", value: target }] };
        }
        const image = { type: "image", url, alt: caption || path.basename(target), data: { hProperties: width ? { width } : {} } };
        return { type: "paragraph", data: { hName: "figure", hProperties: { className: ["obsidian-grid-item"] } },
          children: [image, ...(caption ? [{ type: "paragraph", data: { hName: "figcaption" }, children: [{ type: "text", value: caption }] }] : [])] };
      });
      parent.children[position] = { type: "blockquote", data: { hName: "div", hProperties: {
        className: ["obsidian-image-grid"], style: `--grid-cols:${columns};--grid-gap:${gap}px` } }, children: figures };
    });

    visit(tree, "text", (node, position, parent) => {
      if (!parent || parent.type === "link" || position === undefined || !node.value.includes("[[")) return;
      const children = [];
      let last = 0;
      for (const match of node.value.matchAll(WIKILINK)) {
        const [raw, bang, target, heading, label] = match;
        if (match.index > last) children.push({ type: "text", value: node.value.slice(last, match.index) });
        last = match.index + raw.length;

        if (bang) {
          const url = resolveImage(index, target, noteDirectory);
          if (url) {
            const parts = label?.split("|") ?? [];
            const size = parts.at(-1)?.trim().match(/^(\d{1,4})(?:x(\d{1,4}))?$/);
            const caption = (size ? parts.slice(0, -1).join("|") : label ?? "").trim();
            children.push({ type: "image", url, alt: caption || path.basename(target, path.extname(target)), ...(caption ? { title: "caption: " + caption } : {}), ...(size ? { data: { hProperties: { width: Number(size[1]), ...(size[2] ? { height: Number(size[2]) } : {}) } } } : {}) });
            continue;
          }
        } else {
          const post = resolvePost(index, target);
          if (post) {
            const anchor = heading ? `#${new GithubSlugger().slug(heading.slice(1).trim())}` : "";
            children.push({
              type: "link",
              url: `/blog/${post.slug}/${anchor}`,
              children: [{ type: "text", value: (label ?? (heading ? `${post.title} › ${heading.slice(1).trim()}` : post.title)).trim() }]
            });
            continue;
          }
        }
        unresolved.push(raw);
        children.push({ type: "text", value: label ?? target });
      }
      if (children.length === 0) return;
      if (last < node.value.length) children.push({ type: "text", value: node.value.slice(last) });
      parent.children.splice(position, 1, ...children);
      return position + children.length;
    });

    if (unresolved.length === 0) return;
    if (options.onMissing) return void options.onMissing(unresolved);
    const message = `[wikilinks] ${file?.path ?? "markdown"}: 연결할 수 없는 링크 ${unresolved.join(", ")}`;
    if (options.failOnMissing && !isDraft) throw new Error(message);
    console.warn(message);
  };
}
