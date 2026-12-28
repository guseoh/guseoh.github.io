// Links between posts: does the post exist, will readers see it, and does it have
// that heading? Covers /blog/… and #… links in Markdown and HTML, ::link-mention,
// and [[wikilinks]].
// Wikilinks without a matching post are reported where they are resolved.
import GithubSlugger from "github-slugger";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { remarkWikilinks, resolvePost, WIKILINK } from "../src/plugins/remark-wikilinks.mjs";

const parser = unified().use(remarkParse).use(remarkGfm);
const HREF = /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1/gis;
const MENTION = /^::link-mention\s*\{[^}]*?\b(?:url|href)\s*=\s*["'“‘]([^"'”’]+)/;
const ID = /<[a-z][^>]*?\bid\s*=\s*(["'])(.*?)\1/gis;
/** Parts of every post page that can be linked to. */
const PAGE_IDS = ["comments", "main-content"];

/**
 * `posts` are { file, path, source, draft, slug, aliases }; `path` is absolute and
 * `file` is only repeated in the result. `index` comes from buildWikilinkIndex.
 * Returns { file, line, message, draft } for each link a reader could not follow.
 */
export function findBrokenPostLinks(posts, index, siteUrl) {
  const bySlug = new Map();
  for (const post of posts) for (const slug of [post.slug, ...post.aliases]) bySlug.set(toKey(slug), post);
  const anchors = new Map();
  const anchorsOf = (post) => {
    if (!anchors.has(post)) anchors.set(post, readAnchors(post, index));
    return anchors.get(post);
  };
  const issues = [];

  for (const post of posts) {
    const report = (line, message) => issues.push({ file: post.file, line, message, draft: post.draft });
    const check = (target, anchor, line, link) => {
      if (!target) return report(line, `없는 글로 가는 링크입니다: ${link}`);
      if (target.draft && !post.draft) return report(line, `아직 초안인 글로 가는 링크입니다: ${link}`);
      if (anchor && !anchorsOf(target).has(anchor)) report(line, `링크한 제목이 ${target === post ? "이 글" : "그 글"}에 없습니다: ${link}`);
    };
    const checkUrl = (url, line) => {
      const link = readPostUrl(url, siteUrl);
      if (link) check(link.slug === null ? post : bySlug.get(link.slug), link.anchor, line, url);
    };

    const tree = parser.parse(withoutFrontmatter(post.source));
    visit(tree, ["link", "definition"], (node) => checkUrl(node.url, node.position.start.line));
    visit(tree, "html", (node) => {
      for (const match of node.value.replace(/<!--[\s\S]*?-->/g, "").matchAll(HREF)) checkUrl(match[2], node.position.start.line);
    });
    visit(tree, "text", (node, _position, parent) => {
      if (parent?.type === "link") return;
      const mentioned = node.value.match(MENTION)?.[1];
      if (mentioned) checkUrl(mentioned, node.position.start.line);
      for (const [raw, bang, target, heading, , offset] of [...node.value.matchAll(WIKILINK)].map((match) => [...match, match.index])) {
        const found = !bang && resolvePost(index, target);
        if (!found) continue;
        const line = node.position.start.line + node.value.slice(0, offset).split("\n").length - 1;
        check(bySlug.get(toKey(found.slug)), heading && new GithubSlugger().slug(heading.slice(1).trim()), line, raw);
      }
    });
  }
  return issues;
}

/** `slug` is null for a link inside the same page. Returns null for links to anything but a post. */
function readPostUrl(url, siteUrl) {
  let parsed;
  try {
    if (url.startsWith("#")) return url.length > 1 ? { slug: null, anchor: decodeURIComponent(url.slice(1)) } : null;
    if (!url.startsWith("/") && !url.startsWith(siteUrl)) return null;
    parsed = new URL(url, siteUrl);
    if (parsed.origin !== new URL(siteUrl).origin) return null;
    const slug = toKey(decodeURIComponent(parsed.pathname).match(/^\/blog\/(.+)$/)?.[1] ?? "");
    if (!slug || /^page\/\d+$/.test(slug)) return null;
    return { slug, anchor: decodeURIComponent(parsed.hash.slice(1)) };
  } catch {
    return null;
  }
}

/** The ids Astro gives the headings, and ids written in HTML. */
function readAnchors(post, index) {
  const tree = parser.parse(withoutFrontmatter(post.source));
  unified().use(remarkWikilinks, { index, onMissing: () => undefined }).runSync(tree, { path: post.path, data: {} });
  const slugger = new GithubSlugger();
  const ids = new Set(PAGE_IDS);
  visit(tree, "heading", (node) => ids.add(slugger.slug(textOf(node))));
  visit(tree, "html", (node) => {
    for (const match of node.value.matchAll(ID)) ids.add(match[2]);
  });
  return ids;
}

function textOf(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

/** Keeps the line numbers. */
function withoutFrontmatter(source) {
  return source.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/, (block) => block.replace(/[^\r\n]/g, ""));
}

function toKey(slug) {
  return slug.replace(/^\/+|\/+$/g, "").normalize("NFC");
}
