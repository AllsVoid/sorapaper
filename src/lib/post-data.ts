import type { CollectionEntry } from "astro:content";
import type { Locale } from "@/i18n/config";
import { defaultPostsPerPage } from "../config/types.ts";

export type BlogPost = CollectionEntry<"blog">;

export function getTranslatedPost(post: BlogPost, posts: BlogPost[], targetLocale: Locale) {
  if (!post.data.translationKey) return undefined;
  return posts.find((item) => item.data.lang === targetLocale && item.data.translationKey === post.data.translationKey);
}

export function getHomePageCount(postCount: number, pageSize = defaultPostsPerPage) {
  return Math.max(1, Math.ceil(postCount / pageSize));
}

export function getHomePagination(postCount: number, requestedPage: number, pageSize = defaultPostsPerPage) {
  const total = getHomePageCount(postCount, pageSize);
  const page = Math.min(requestedPage, total);
  const path = (number: number) => number === 1 ? "/" : `/page/${number}/`;
  return {
    page,
    total,
    previous: page > 1 ? path(page - 1) : undefined,
    next: page < total ? path(page + 1) : undefined,
    fallback: requestedPage !== page ? path(page) : undefined
  };
}

export function getHomePostItems(posts: BlogPost[], page = 1, pageSize = defaultPostsPerPage) {
  const pinned = posts.filter((post) => post.data.pinned).slice(0, pageSize);
  const pinnedIds = new Set(pinned.map((post) => post.id));
  const regular = posts.filter((post) => !pinnedIds.has(post.id));
  const start = (page - 1) * pageSize;
  return [...pinned, ...regular].slice(start, start + pageSize).map((entry, index) => ({
    entry,
    featured: page === 1 && (index === 0 || entry.data.pinned)
  }));
}

export function getRecentUpdates(posts: BlogPost[]) {
  return posts
    .flatMap((post) => {
      const { updatedDate, pubDate } = post.data;
      return updatedDate && updatedDate > pubDate ? [{ post, updatedDate }] : [];
    })
    .sort((a, b) => b.updatedDate.getTime() - a.updatedDate.getTime())
    .slice(0, 3);
}

export function getPostSlug(post: BlogPost) {
  return post.data.slug ?? post.id.replace(/\.(md|mdx)$/i, "");
}

type SlugOwner = { name: string; id: string };

function registerSlug(owners: Map<string, SlugOwner>, kind: "tag" | "series", slug: string, name: string, id: string) {
  const owner = owners.get(slug);
  if (owner && owner.name.toLowerCase() !== name.toLowerCase()) {
    throw new Error(
      `Conflicting ${kind} slug "${slug}" for "${owner.name}" in "${owner.id}" and "${name}" in "${id}".`
    );
  }
  if (!owner) owners.set(slug, { name, id });
}

export function assertUniquePostRoutes(posts: BlogPost[]) {
  const postBySlug = new Map<string, BlogPost>();
  const translations = new Map<string, string>();
  const tags = new Map<string, SlugOwner>();
  const series = new Map<string, SlugOwner>();
  const progress = new Map<string, { published: number; total?: number }>();

  for (const post of posts) {
    const slug = getPostSlug(post);
    const existingPost = postBySlug.get(slug);
    if (existingPost) {
      const kind = existingPost.data.draft || post.data.draft ? "post" : "published post";
      throw new Error(
        `Duplicate ${kind} slug "${slug}" in "${existingPost.id}" and "${post.id}".`
      );
    }
    postBySlug.set(slug, post);
    // Drafts share collection IDs with published posts but have no public routes.
    if (post.data.draft) continue;

    const { lang, translationKey } = post.data;
    if (translationKey) {
      const key = `${lang}:${translationKey}`;
      const existingId = translations.get(key);
      if (existingId !== undefined) {
        throw new Error(
          `Duplicate published translationKey "${translationKey}" for "${lang}" in "${existingId}" and "${post.id}".`
        );
      }
      translations.set(key, post.id);
    }

    for (const tag of post.data.tags) {
      const name = tag.trim();
      if (!name) throw new Error(`Empty tag in "${post.id}".`);
      registerSlug(tags, "tag", getTagSlug(name), name, post.id);
    }
    const name = post.data.series?.trim();
    if (name) {
      const slug = getSeriesSlug(name);
      registerSlug(series, "series", slug, name, post.id);
      const key = lang + ":" + slug;
      const state = progress.get(key) ?? { published: 0 };
      state.total ??= post.data.seriesTotal;
      state.published++;
      if (state.total && ((post.data.seriesTotal && post.data.seriesTotal !== state.total) || state.published > state.total)) {
        throw new Error(`Inconsistent seriesTotal for "${name}" (${lang}) in "${post.id}".`);
      }
      progress.set(key, state);
    }
  }
}

export function formatPostDate(date: Date, locale: Locale, precision: "day" | "month") {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", {
    timeZone: "UTC",
    year: precision === "day" ? "numeric" : undefined,
    month: "short",
    day: precision === "day" ? "numeric" : undefined
  }).format(date);
}

export function getAllTags(posts: BlogPost[]) {
  const tags = new Map<string, { name: string; count: number; slug: string }>();
  for (const post of posts) {
    const seen = new Set<string>();
    for (const tag of post.data.tags) {
      const slug = getTagSlug(tag);
      if (seen.has(slug)) continue;
      seen.add(slug);
      const entry = tags.get(slug) ?? { name: tag.trim(), count: 0, slug };
      entry.count++;
      tags.set(slug, entry);
    }
  }
  return [...tags.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getTagSlug(tag: string) {
  const normalized = tag.normalize("NFKC").trim().toLowerCase();
  const slug = normalized
    .replace(/[\s\\/?#%]+/g, "-")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || [...normalized].map((character) => character.codePointAt(0)?.toString(16)).join("-");
}

export function getArchiveGroups(posts: BlogPost[]) {
  const groups = new Map<string, BlogPost[]>();
  for (const post of posts) {
    const year = String(post.data.pubDate.getUTCFullYear());
    groups.set(year, [...(groups.get(year) ?? []), post]);
  }
  return [...groups.entries()].sort(([a], [b]) => Number(b) - Number(a));
}

export function getTimelineMonthGroups(posts: BlogPost[]) {
  const groups = new Map<string, { key: string; date: Date; posts: BlogPost[] }>();
  for (const post of posts) {
    const date = post.data.pubDate;
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    const group = groups.get(key) ?? { key, date, posts: [] };
    group.posts.push(post);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function getSeriesSlug(series: string) {
  return series.trim().toLowerCase().replace(/\s+/g, "-").replace(/[\\/?#]+/g, "-").replace(/-+/g, "-");
}

export function getSeriesPosts(posts: BlogPost[], series: string) {
  return posts
    .filter((post) => post.data.series?.trim().toLowerCase() === series.trim().toLowerCase())
    .sort((a, b) => {
      const aOrder = a.data.seriesOrder;
      const bOrder = b.data.seriesOrder;
      if (aOrder !== undefined || bOrder !== undefined) {
        if (aOrder === undefined) return 1;
        if (bOrder === undefined) return -1;
        if (aOrder !== bOrder) return aOrder - bOrder;
      }
      return a.data.pubDate.getTime() - b.data.pubDate.getTime();
    });
}

export function getAllSeries(posts: BlogPost[]) {
  const seriesMap = new Map<string, { name: string; posts: BlogPost[] }>();

  for (const post of posts) {
    const name = post.data.series?.trim();
    if (!name) continue;
    const slug = getSeriesSlug(name);
    const entry = seriesMap.get(slug) ?? { name, posts: [] };
    entry.posts.push(post);
    seriesMap.set(slug, entry);
  }

  return [...seriesMap.entries()]
    .map(([slug, entry]) => ({ slug, name: entry.name, posts: getSeriesPosts(entry.posts, entry.name) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
