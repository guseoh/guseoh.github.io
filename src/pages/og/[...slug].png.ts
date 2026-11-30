import type { APIContext } from "astro";
import type { CollectionEntry } from "astro:content";
import { getRenderablePosts } from "../../utils/content/posts";
import { renderPostOgSvg } from "../../utils/ogImage";
import { renderOgPng } from "../../utils/renderOgPng";
import { getPostSlug } from "../../utils/posts";

export async function getStaticPaths() {
  const posts = await getRenderablePosts();
  return posts.map((post) => ({
    params: { slug: getPostSlug(post) },
    props: { post }
  }));
}

export async function GET(context: APIContext) {
  const { post } = context.props as { post: CollectionEntry<"blog"> };
  const png = await renderOgPng(renderPostOgSvg(post));
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
