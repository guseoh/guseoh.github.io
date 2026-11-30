// Lightweight index for the site panel: titles and taxonomy only, no body text.
// Pages render categories and the current topic in HTML; other topics and the
// panel filter load this file on first use, so page size does not grow with
// the number of posts.
import { getPublishedPostsSorted } from "../utils/content/posts";
import { getCategoryName, getCategorySlug } from "../utils/categories";
import { getPostPath } from "../utils/posts";
import { formatTagName } from "../utils/tags";

export type NavPost = {
  title: string;
  url: string;
  date: string;
  category: string;
  categoryName: string;
  series?: string;
  tags: string[];
};

export async function GET() {
  const posts = await getPublishedPostsSorted();
  const items: NavPost[] = posts.map((post) => ({
    title: post.data.title,
    url: getPostPath(post),
    date: post.data.date.toISOString().slice(0, 10),
    category: getCategorySlug(post),
    categoryName: getCategoryName(post),
    ...(post.data.series ? { series: post.data.series } : {}),
    tags: post.data.tags.map(formatTagName)
  }));

  return new Response(JSON.stringify(items), {
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
