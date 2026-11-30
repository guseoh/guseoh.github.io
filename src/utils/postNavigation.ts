import type { CollectionEntry } from "astro:content";
import { resolveSeriesId } from "./series";
import { compareLearningOrder } from "./postOrder";

export function getAdjacentPosts(posts: CollectionEntry<"blog">[], currentPostId: string) {
  const currentIndex = posts.findIndex((entry) => entry.id === currentPostId);

  return {
    newerPost: currentIndex > 0 ? posts[currentIndex - 1] : undefined,
    olderPost: currentIndex >= 0 && currentIndex < posts.length - 1 ? posts[currentIndex + 1] : undefined
  };
}

export function getSeriesPosts(posts: CollectionEntry<"blog">[], seriesName?: string) {
  const normalizedSeriesName = seriesName?.trim();
  if (!normalizedSeriesName) return [];
  const seriesId = resolveSeriesId(normalizedSeriesName);

  return posts
    .filter((entry) => {
      const entrySeries = entry.data.series?.trim();
      return entrySeries ? resolveSeriesId(entrySeries) === seriesId : false;
    })
    .sort(compareLearningOrder);
}

// Reading order comes only from an explicit series; categories do not form paths.
export function getLearningPathPosts(
  posts: CollectionEntry<"blog">[],
  currentPost: CollectionEntry<"blog">
) {
  return getSeriesPosts(posts, currentPost.data.series);
}
