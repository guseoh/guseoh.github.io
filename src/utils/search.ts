import type { CollectionEntry } from "astro:content";
import { getPostDescription, getPostPath, getPostSlug, getReadingTime } from "./posts";

import type { SearchIndexItem } from "./searchRanking";
export * from "./searchRanking";

export function buildSearchIndex(
  posts: CollectionEntry<"blog">[],
  headingsById: ReadonlyMap<string, Array<{ id: string; text: string }>> = new Map()
): SearchIndexItem[] {
  return posts.map((post) => {
    const description = getPostDescription(post);
    const category = post.data.category?.trim() || "Uncategorized";
    const series = post.data.series?.trim() || "";
    // Searchable prose and code are stored separately. An extra excerpt would
    // duplicate the opening 280 characters of the already indexed bodyText.
    const { bodyText, codeText } = extractSearchableContent(post.body ?? "");

    return {
      title: post.data.title,
      description,
      category,
      tags: post.data.tags,
      series,
      date: post.data.date.toISOString(),
      updated: post.data.updated?.toISOString(),
      slug: getPostSlug(post),
      url: getPostPath(post),
      readingTime: getReadingTime(post),
      bodyText,
      codeText,
      ...(headingsById.has(post.id) ? { headings: headingsById.get(post.id) } : {})
    };
  });
}

function extractSearchableContent(source: string) {
  const codeFragments: string[] = [];
  const normalizedSource = source.replace(/\r\n?/g, "\n");

  // Fenced blocks support both backticks and tildes, with language metadata.
  const withoutFences = normalizedSource.replace(
    /(^|\n)[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)\n[ \t]*\2[ \t]*(?=\n|$)/g,
    (_whole, prefix: string, _fence: string, code: string) => {
      codeFragments.push(code);
      return prefix + " ";
    }
  );

  // Inline code is searchable even when the token never appears in prose.
  const withoutInlineCode = withoutFences.replace(/(`+)([^\n]*?)\1/g, (_whole, _ticks: string, code: string) => {
    codeFragments.push(code);
    return code;
  });

  const bodyText = withoutInlineCode
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, " ")
    .replace(/^>\s?/gm, " ")
    .replace(/[*_~>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const codeText = codeFragments.join(" ").replace(/\s+/g, " ").trim();
  return { bodyText, codeText };
}
