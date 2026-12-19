import { z } from "astro/zod";

const imageMeta = z.object({
  src: z.string(),
  alt: z.string()
});

export const postSlug = z.string().trim().min(1).regex(
  /^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*(?:\/[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)*$/u,
  "Slug segments may contain letters, numbers, hyphens and underscores, separated by single slashes."
);

export const blogSchema = z.object({
  title: z.string(),
  description: z.string(),
  excerpt: z.string().optional(),
  slug: postSlug.optional(),
  lang: z.enum(["zh", "en"]).default("en"),
  translationKey: z.string().optional(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().default("Notes"),
  draft: z.boolean().default(false),
  cover: imageMeta.optional(),
  ogImage: z.string().optional(),
  related: z.array(postSlug).optional(),
  series: z.string().optional(),
  seriesOrder: z.number().int().positive().optional(),
  toc: z.boolean().default(true),
  pinned: z.boolean().default(false)
});

export const friendsSchema = z.object({
  name: z.string(),
  description: z.string(),
  href: z.url(),
  avatar: z.string().optional(),
  tags: z.array(z.string()).default([])
});
