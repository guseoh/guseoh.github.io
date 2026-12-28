// Finds published posts whose built page has no article body.
// Astro's glob loader catches Markdown render errors, logs them and stores the
// entry without HTML, so `astro build` exits 0 and ships an empty article.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";

// The wrapper around <Content /> in src/pages/blog/[...slug].astro.
const BODY_OPEN = /<div\b[^>]*\bclass="(?:[^"]*\s)?post__content(?:\s[^"]*)?"[^>]*>/;
const EMPTY_BODY = /^(?:\s|<!--[\s\S]*?-->)*<\/div>/;

/** @returns {"ok" | "empty" | "missing"} */
export function inspectArticleBody(html) {
  const open = html.match(BODY_OPEN);
  if (!open) return "missing";
  return EMPTY_BODY.test(html.slice(open.index + open[0].length)) ? "empty" : "ok";
}

// Same rules as generateId in src/content.config.ts and normalizePostSlug in src/utils/posts.ts.
function postSlug(relativePath, frontmatter) {
  const explicit = typeof frontmatter.slug === "string" ? frontmatter.slug.trim() : "";
  const slug = explicit || relativePath.replace(/\.md$/i, "").split(path.sep)
    .map((part) => part.toLowerCase().replace(/\s+/g, "-")).join("/");
  return slug.replace(/^\/+/, "").replace(/^blog\/+/i, "").replace(/\/+$/, "");
}

export async function auditRenderedPosts(root) {
  const blogRoot = path.join(root, "src/content/blog");
  const failures = [];
  let checked = 0;

  for (const entry of await readdir(blogRoot, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md") || entry.name.startsWith("_")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const { frontmatter } = parseFrontmatter(await readFile(file, "utf8"));
    const slug = postSlug(path.relative(blogRoot, file), frontmatter);
    // Drafts and UI fixtures are not emitted in dist (see isPublic in src/utils/content/posts.ts).
    if (frontmatter.draft === true || slug.startsWith("ui-preview/")) continue;

    checked++;
    const source = path.relative(root, file);
    const htmlFile = path.join(root, "dist/blog", slug, "index.html");
    let html;
    try {
      html = await readFile(htmlFile, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      failures.push(source + ": missing published page " + path.relative(root, htmlFile));
      continue;
    }

    const body = inspectArticleBody(html);
    if (body === "empty") {
      failures.push(source + ": published with an empty article body; see \"Error rendering\" in the astro build log above");
    } else if (body === "missing") {
      failures.push(source + ": no .post__content element in " + path.relative(root, htmlFile));
    }
  }

  return { checked, failures };
}
