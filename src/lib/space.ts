import { spacePages, type LocaleCode, type Localized, type SoraPaperThemeConfig } from "../config/types.ts";
import { getArchiveGroups, getPostSlug, getTranslatedPost, type BlogPost } from "./post-data.ts";

export type { Localized } from "../config/types.ts";

export function localText(value: Localized, locale: LocaleCode) {
  return typeof value === "string" ? value : value[locale];
}

export function enabledPages(options: SoraPaperThemeConfig["space"]) {
  return spacePages.filter((key) => options[key]);
}

export function getAlbums(photos: { data: { album?: string; albumTitle?: Localized; draft: boolean } }[]) {
  const albums = new Map<string, Localized>();
  for (const { data: { draft, album, albumTitle } } of photos) {
    if (draft || !album) continue;
    const previous = albums.get(album);
    if (albumTitle && previous && (["zh", "en"] as const).some((lang) =>
      localText(albumTitle, lang) !== localText(previous, lang))) {
      throw new Error('Conflicting album titles for "' + album + '".');
    }
    if (albumTitle) albums.set(album, albumTitle);
  }
  for (const { data: { draft, album } } of photos) {
    if (!draft && album && !albums.has(album)) albums.set(album, album);
  }
  return albums;
}

export function spacePosts(slugs: string[], published: BlogPost[], locale: LocaleCode) {
  if (!slugs.length) return [];
  const posts = published.filter((entry) => !entry.data.draft);
  const result = new Set<BlogPost>();
  for (const slug of slugs) {
    const post = posts.find((entry) => getPostSlug(entry) === slug);
    if (!post) continue;
    const translated = post.data.lang === locale ? post : getTranslatedPost(post, posts, locale);
    if (translated) result.add(translated);
  }
  return [...result];
}

export function writingStats(entries: { post: BlogPost; words: number }[], locale: LocaleCode) {
  const published = entries.filter(({ post }) => !post.data.draft);
  const otherKeys = new Set(published.filter(({ post }) => post.data.lang !== locale)
    .map(({ post }) => post.data.translationKey).filter(Boolean));
  const local = published.filter(({ post }) => post.data.lang === locale);
  const posts = local.map(({ post }) => post);
  const years = getArchiveGroups(posts).map(([year, group]) => {
    const months = Array<number>(12).fill(0);
    for (const post of group) months[post.data.pubDate.getUTCMonth()]++;
    return { year, months, count: group.length };
  });
  const translated = posts.filter(({ data }) => data.translationKey && otherKeys.has(data.translationKey)).length;
  return {
    posts,
    years,
    words: local.reduce((sum, entry) => sum + entry.words, 0),
    longest: local.filter(({ words }) => words > 0).sort((a, b) => b.words - a.words)[0],
    coverage: posts.length ? Math.round(100 * translated / posts.length) : 0
  };
}
