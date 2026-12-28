import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import seriesData from "./data/series.json";

const configuredSeriesIds = new Set(
  (seriesData as Array<{ id: string }>).map((series) => series.id)
);

const blogSchema = z.object({
  title: z.string().trim().min(1),
  // Required once the post is published (see superRefine).
  description: z.string().trim(),
  date: z.date(),
  updated: z.date().optional(),
  lastVerified: z.date().optional(),
  category: z.string().trim().min(1),
  tags: z.array(z.string()).default([]),
  // Optional: the URL defaults to the file path (see generateId below).
  slug: z.string().trim().min(1).optional(),
  aliases: z.array(z.string().trim().min(1)).default([]),
  commentKey: z.string().trim().min(1).optional(),
  series: z.string().trim().optional().refine(
    (seriesId) => !seriesId || configuredSeriesIds.has(seriesId),
    {
      message: "등록되지 않은 Series id입니다. src/data/series.json에 Series를 추가하거나 올바른 id를 사용해 주세요."
    }
  ),
  chapter: z.number().int().positive().optional(),
  featured: z.boolean().default(false),
  // Optional thumbnail path relative to the post; defaults to the first body image.
  cover: z.string().trim().optional(),
  // Optional 2-5 line summary shown above the article ("이 글에서 다루는 것").
  summary: z.array(z.string().trim().min(1)).max(6).optional(),
  testedWith: z.record(z.string().trim().min(1), z.string().trim().min(1)).optional(),
  draft: z.boolean().default(false)
}).superRefine((data, context) => {
  if (!data.draft && !data.description) {
    context.addIssue({
      code: "custom",
      path: ["description"],
      message: "발행한 글에는 description이 필요합니다."
    });
  }

  if (data.updated && data.updated < data.date) {
    context.addIssue({
      code: "custom",
      path: ["updated"],
      message: "updated는 date보다 빠를 수 없습니다."
    });
  }

  if (data.lastVerified && data.lastVerified < data.date) {
    context.addIssue({
      code: "custom",
      path: ["lastVerified"],
      message: "lastVerified는 date보다 빠를 수 없습니다."
    });
  }

  const normalizedTags = data.tags.map((tag) => tag.trim().toLowerCase());
  if (new Set(normalizedTags).size !== normalizedTags.length) {
    context.addIssue({
      code: "custom",
      path: ["tags"],
      message: "tags에는 중복 값을 사용할 수 없습니다."
    });
  }
});

const blog = defineCollection({
  loader: glob({
    // Use [^_], not [!_]: Astro's dev watcher does not read [!_] as a negated class,
    // so edited posts would not reload. Covered by scripts/content-glob.test.mjs.
    pattern: "**/[^_]*.md",
    base: "./src/content/blog",
    // URL slug = file path, lowercased, spaces to hyphens (e.g. DB/flyway/flyway.md
    // -> db/flyway/flyway). A frontmatter slug overrides it. Scripts mirror this
    // rule in legacySlugFor(), so keep them in sync.
    generateId: ({ entry, data }) =>
      typeof data.slug === "string" && data.slug.trim()
        ? data.slug.trim()
        : entry.replace(/\.md$/i, "").split("/").map((part) => part.toLowerCase().replace(/\s+/g, "-")).join("/")
  }),
  schema: blogSchema,
});

export const collections = { blog };
