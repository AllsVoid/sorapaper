import { getPostSlug, getTagSlug, type BlogPost } from "./post-data.ts";

const limit = 3;

export function getRelatedPosts(post: BlogPost, posts: BlogPost[]) {
  const candidates = posts.filter((item) =>
    item.id !== post.id && item.data.lang === post.data.lang && !item.data.draft
  );
  if (post.data.related) {
    const bySlug = new Map(candidates.map((item) => [getPostSlug(item), item]));
    return [...new Set(post.data.related)]
      .map((slug) => bySlug.get(slug))
      .filter((item): item is BlogPost => item !== undefined)
      .slice(0, limit);
  }

  const tags = new Set(post.data.tags.map(getTagSlug));
  const series = post.data.series?.trim().toLowerCase();
  const category = post.data.category.trim().toLowerCase();
  return candidates.map((item) => {
    let score = 0;
    if (series && series === item.data.series?.trim().toLowerCase()) score += 10;
    for (const tag of new Set(item.data.tags.map(getTagSlug))) {
      if (tags.has(tag)) score += 3;
    }
    if (category && category === item.data.category.trim().toLowerCase()) score += 2;
    return { item, score };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.item.data.pubDate.getTime() - a.item.data.pubDate.getTime())
    .slice(0, limit)
    .map(({ item }) => item);
}
