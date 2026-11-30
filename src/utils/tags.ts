import type { CollectionEntry } from "astro:content";
import tagMetadata from "../data/tags.json";
import { normalizeTaxonomySlug } from "./taxonomySlug";

// tags.json only fixes display names (e.g. "MySQL") and merges spelling
// variants through aliases. Every tag used by a published post gets a page.
export type TagMetadata = {
  slug: string;
  name: string;
  aliases?: string[];
};

export type TagSummary = {
  tag: string;
  name: string;
  count: number;
};

const TAG_METADATA_LIST = tagMetadata as TagMetadata[];
const TAG_METADATA = new Map(TAG_METADATA_LIST.map((entry) => [entry.slug, entry]));
const TAG_ALIAS_TO_SLUG = new Map<string, string>();

for (const entry of TAG_METADATA_LIST) {
  TAG_ALIAS_TO_SLUG.set(entry.slug, entry.slug);
  for (const alias of entry.aliases ?? []) {
    TAG_ALIAS_TO_SLUG.set(normalizeTag(alias), entry.slug);
  }
}

export function normalizeTag(tag: string) {
  return normalizeTaxonomySlug(tag);
}

export function resolveTagSlug(tag: string) {
  const normalized = normalizeTag(tag);
  return TAG_ALIAS_TO_SLUG.get(normalized) ?? normalized;
}

export function formatTagName(tag: string) {
  const trimmed = tag.trim();
  return TAG_METADATA.get(resolveTagSlug(trimmed))?.name ?? trimmed;
}

export function getTagHref(tag: string) {
  return `/tags/${resolveTagSlug(tag)}/`;
}

export function getTagAliases(slug: string) {
  return TAG_METADATA.get(slug)?.aliases?.map(normalizeTag).filter((alias) => alias && alias !== slug) ?? [];
}

/** Tags used by the given posts, most used first. */
export function buildTagSummary(posts: CollectionEntry<"blog">[]): TagSummary[] {
  const counts = new Map<string, { count: number; name: string }>();

  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const tag = resolveTagSlug(rawTag);
      if (!tag) continue;
      const entry = counts.get(tag);
      if (entry) entry.count += 1;
      else counts.set(tag, { count: 1, name: formatTagName(rawTag) });
    }
  }

  return Array.from(counts.entries())
    .map(([tag, { count, name }]) => ({ tag, count, name }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ko-KR"));
}
