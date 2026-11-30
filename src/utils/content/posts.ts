import { getCollection, type CollectionEntry } from "astro:content";
import { getPostAliases, getPostSlug, normalizePostSlug, sortPostsByDate } from "../posts";

export function isUiFixture(post: CollectionEntry<"blog">) {
  return getPostSlug(post).startsWith("ui-preview/");
}

function isPublic(post: CollectionEntry<"blog">) {
  return !post.data.draft && !isUiFixture(post);
}

// Drafts and UI fixtures get a page only on the local dev server, for writing
// and visual checks. Production builds never emit them.
export async function getRenderablePosts() {
  return getCollection("blog", (post) => import.meta.env.DEV || isPublic(post));
}

export async function getPublishedPosts() {
  return getCollection("blog", isPublic);
}

export async function getPublishedPostsSorted() {
  return sortPostsByDate(await getPublishedPosts());
}

export async function getLatestPublishedPost() {
  return (await getPublishedPostsSorted())[0];
}

export async function getPostBySlug(slug: string) {
  const normalizedSlug = normalizePostSlug(slug);
  const posts = await getRenderablePosts();

  return posts.find((post) => {
    if (getPostSlug(post) === normalizedSlug) return true;
    return getPostAliases(post).some((alias) => normalizePostSlug(alias) === normalizedSlug);
  });
}

export function findPostBySlug(posts: CollectionEntry<"blog">[], slug: string) {
  const normalizedSlug = normalizePostSlug(slug);

  return posts.find((post) => getPostSlug(post) === normalizedSlug);
}
