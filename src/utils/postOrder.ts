import type { CollectionEntry } from "astro:content";

// Series order: chapter first, then newest publication.
export function compareLearningOrder(a: CollectionEntry<"blog">, b: CollectionEntry<"blog">) {
  const orderA = a.data.chapter ?? Number.MAX_SAFE_INTEGER;
  const orderB = b.data.chapter ?? Number.MAX_SAFE_INTEGER;

  if (orderA !== orderB) return orderA - orderB;
  return b.data.date.valueOf() - a.data.date.valueOf();
}
