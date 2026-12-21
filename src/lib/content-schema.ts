import { z } from "astro/zod";
import { postSlugPattern } from "./post-slug.mjs";

const imageMeta = z.object({
  src: z.string(),
  alt: z.string()
});

export const postSlug = z.string().trim().min(1).regex(
  postSlugPattern,
  "Slug segments may contain letters, numbers, hyphens and underscores, separated by single slashes."
);

const referenceText = z.string().trim().min(1);

export const referencesSchema = z.array(z.object({
  id: z.string().regex(/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u, "Invalid reference ID."),
  title: referenceText,
  url: z.string().trim().regex(/^https?:\/\/[^\s\\/][^\s\\]*$/i, "Expected an absolute HTTP(S) URL.").pipe(z.url()),
  author: referenceText.optional(),
  year: z.number().int().positive().optional()
})).superRefine((references, ctx) => {
  const seen = new Set<string>();
  references.forEach(({ id }, index) => {
    if (seen.has(id)) {
      ctx.addIssue({ code: "custom", path: [index, "id"], message: `Duplicate reference ID "${id}".` });
    }
    seen.add(id);
  });
});

export const blogSchema = z.object({
  title: z.string(),
  description: z.string(),
  excerpt: z.string().optional(),
  slug: postSlug.optional(),
  lang: z.enum(["zh", "en"]).default("en"),
  translationKey: z.string().optional(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  revisions: z.array(z.object({
    date: z.union([z.date(), z.iso.date()]).pipe(z.coerce.date()),
    summary: z.string().trim().min(1)
  })).optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().default("Notes"),
  draft: z.boolean().default(false),
  cover: imageMeta.optional(),
  ogImage: z.string().optional(),
  related: z.array(postSlug).optional(),
  references: referencesSchema.optional(),
  series: z.string().optional(),
  seriesOrder: z.number().int().positive().optional(),
  toc: z.boolean().default(true),
  pinned: z.boolean().default(false)
}).transform((post, ctx) => {
  const { pubDate, revisions } = post;
  revisions?.forEach(({ date }, index) => {
    if (date.toISOString().slice(0, 10) < pubDate.toISOString().slice(0, 10)) {
      ctx.addIssue({ code: "custom", path: ["revisions", index, "date"], message: "Revision predates publication." });
    }
  });
  // Normalize once so the article, recent updates and Open Graph agree.
  revisions?.sort((a, b) => b.date.getTime() - a.date.getTime());
  const latest = revisions?.[0]?.date;
  if (latest && latest > (post.updatedDate ?? post.pubDate)) post.updatedDate = latest;
  return post;
});

export const friendsSchema = z.object({
  name: z.string(),
  description: z.string(),
  href: z.url(),
  avatar: z.string().optional(),
  tags: z.array(z.string()).default([])
});
