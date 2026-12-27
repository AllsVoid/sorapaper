import { z } from "astro/zod";
import { postSlugPattern } from "./post-slug.ts";

const imageMeta = z.object({
  src: z.string(),
  alt: z.string()
});

export const postSlug = z.string().trim().min(1).regex(
  postSlugPattern,
  "Slug segments may contain letters, numbers, hyphens and underscores, separated by single slashes."
);

const referenceText = z.string().trim().min(1);
const webUrl = z.string().trim().regex(/^https?:\/\/[^\s\\/][^\s\\]*$/i, "Expected an absolute HTTP(S) URL.").pipe(z.url());

export const referencesSchema = z.array(z.object({
  id: z.string().regex(/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u, "Invalid reference ID."),
  title: referenceText,
  url: webUrl,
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
  seriesTotal: z.number().int().positive().optional(),
  toc: z.boolean().default(true),
  comments: z.boolean().optional(),
  pinned: z.boolean().default(false)
}).transform((post, ctx) => {
  const { pubDate, revisions } = post;
  if (post.seriesTotal && !post.series?.trim()) {
    ctx.addIssue({ code: "custom", path: ["seriesTotal"], message: "A series total requires a series name." });
  }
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

const localized = z.union([referenceText, z.object({ zh: referenceText, en: referenceText })]);
const asset = z.union([webUrl, referenceText.regex(/^\/(?!\/)[^\\]+$/, "Expected a path from the site root.")]);
const published = { draft: z.boolean().default(false) };
const dated = z.union([z.date(), z.iso.date(), z.iso.datetime({ offset: true })]).pipe(z.coerce.date());

export const momentsSchema = z.object({
  ...published,
  date: dated,
  references: referencesSchema.optional(),
  summary: referenceText.optional(),
  lang: z.enum(["zh", "en"]).optional(),
  mood: referenceText.optional(),
  tags: z.array(referenceText).default([])
});

export const photosSchema = z.object({
  ...published,
  src: asset,
  alt: localized,
  date: dated,
  album: referenceText.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase album slug.").optional(),
  albumTitle: localized.optional(),
  live: asset.optional(),
  exif: z.boolean().default(false),
  camera: referenceText.optional(),
  lens: referenceText.optional(),
  exposure: referenceText.optional()
});

const work = {
  ...published,
  name: localized,
  cover: asset.optional(),
  related: z.array(postSlug).default([])
};

export const projectsSchema = z.object({
  ...work,
  description: localized,
  status: z.enum(["active", "paused", "archived"]).default("active"),
  tech: z.array(referenceText).default([]),
  repository: webUrl.optional(),
  demo: asset.optional(),
  order: z.number().int().default(0)
});

export const collectionsSchema = z.object({
  ...work,
  kind: z.enum(["book", "movie", "music"]),
  creator: localized.optional(),
  status: z.enum(["planned", "current", "finished"]).default("finished"),
  rating: z.number().min(0).max(5).optional(),
  date: dated.optional(),
  note: localized.optional(),
  href: webUrl.optional()
});
