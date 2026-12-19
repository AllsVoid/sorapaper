import { getTagSlug, type BlogPost } from "./post-data.ts";

interface Category {
  slug: string;
  name: string;
  posts: BlogPost[];
}

export function getAllCategories(posts: BlogPost[]) {
  const categories = new Map<string, Category>();
  for (const post of posts) {
    const name = post.data.category.trim();
    if (!name) continue;
    const slug = getTagSlug(name);
    const category = categories.get(slug);
    if (!category) {
      categories.set(slug, { name, slug, posts: [post] });
    } else if (category.name.toLowerCase() !== name.toLowerCase()) {
      throw new Error(
        `Conflicting category slug "${slug}" for "${category.name}" in "${category.posts[0].id}" and "${name}" in "${post.id}".`
      );
    } else {
      category.posts.push(post);
    }
  }
  return [...categories.values()].sort((a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name));
}

export function getLocalizedCategory(source: Category, categories: Category[]) {
  const direct = categories.find((category) => category.slug === source.slug);
  if (direct) return direct;

  const keys = new Set(source.posts.map((post) => post.data.translationKey).filter(Boolean));
  const matches = categories.filter((category) =>
    category.posts.some((post) => post.data.translationKey && keys.has(post.data.translationKey))
  );
  return matches.length === 1 ? matches[0] : undefined;
}
