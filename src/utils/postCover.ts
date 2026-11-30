// Picks a list/card thumbnail for a post: the frontmatter `cover`, otherwise
// the first local image in the Markdown body (like most blog platforms).
// Returns undefined when the post has no local image; callers then draw a
// category-coloured fallback cover.
import type { ImageMetadata } from "astro";
import type { CollectionEntry } from "astro:content";

const IMAGES = import.meta.glob<{ default: ImageMetadata }>(
  "/src/content/blog/**/*.{png,jpg,jpeg,webp,gif,avif}",
  { eager: true }
);

// ![alt](path "title") or ![alt](<path with spaces> "title")
const IMAGE_PATTERN = /!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))/;

function firstImageReference(markdown: string) {
  const match = markdown.match(IMAGE_PATTERN);
  return match?.[1] ?? match?.[2];
}

function joinPosix(directory: string, reference: string) {
  const parts = directory.split("/");
  for (const segment of reference.split("/")) {
    if (segment === "..") parts.pop();
    else if (segment !== "." && segment !== "") parts.push(segment);
  }
  return parts.join("/");
}

export function getPostCover(post: CollectionEntry<"blog">): ImageMetadata | undefined {
  const reference = post.data.cover?.trim() || firstImageReference(post.body ?? "");
  if (!reference || /^(https?:)?\/\//.test(reference)) return undefined;

  const filePath = (post as { filePath?: string }).filePath?.replace(/\\/g, "/");
  if (!filePath) return undefined;
  const directory = "/" + filePath.slice(0, filePath.lastIndexOf("/")).replace(/^\/+/, "");
  let decoded = reference;
  try {
    decoded = decodeURI(reference);
  } catch {
    // Keep the raw reference when it is not valid percent-encoding.
  }
  return IMAGES[joinPosix(directory, decoded)]?.default;
}
