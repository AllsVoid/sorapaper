import type { CollectionEntry } from "astro:content";
import { normalizeBase } from "./base-path.ts";
import { getPostSlug, type BlogPost } from "./post-data.ts";

export interface PostLinkRecord {
  href: string;
  wiki: boolean;
  id: string;
  preview?: number;
}

interface LinkDocument {
  post: BlogPost | CollectionEntry<"moments">;
  headings: { slug: string }[];
  remarkPluginFrontmatter: {
    sorapaperPostLinks?: PostLinkRecord[];
    sorapaperCitationErrors?: string[];
  };
}

export interface PostMention {
  post: BlogPost;
  hash: string;
}

export interface PostLinks {
  outgoing: PostMention[];
  incoming: PostMention[];
  previews: Map<BlogPost, number[]>;
}

function resolveTarget(href: string, source: string, directory: string) {
  const origin = "https://sorapaper.local";
  try {
    const url = new URL(href, origin + directory + source + "/");
    if (url.origin !== origin || !url.pathname.startsWith(directory)) return;
    return {
      slug: decodeURIComponent(url.pathname.slice(directory.length)).replace(/\/$/, ""),
      hash: url.hash,
      heading: decodeURIComponent(url.hash.slice(1))
    };
  } catch {
    // Malformed ordinary URLs are reported by doctor. Wiki links must resolve below.
  }
}

export function indexPostLinks(documents: LinkDocument[], base = "/") {
  const directory = new URL(normalizeBase(base).replace(/\/$/, "") + "/posts/", "https://sorapaper.local").pathname;
  const links = new Map<string, PostLinks>();
  const published = new Map<string, { post: BlogPost; headings: LinkDocument["headings"] }>();
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const { post, headings } of documents) {
    if (post.collection !== "blog" || post.data.draft) continue;
    const slug = getPostSlug(post);
    published.set(slug, { post, headings });
    links.set(slug, { outgoing: [], incoming: [], previews: new Map() });
  }

  for (const { post, remarkPluginFrontmatter: metadata } of documents) {
    const moment = post.collection === "moments";
    const source = moment ? "" : getPostSlug(post);
    const problems = post.data.draft ? warnings : errors;
    const location = moment ? "moments/" + post.id : post.id;
    const report = (message: string) => problems.push(`${location}: ${message}`);
    metadata.sorapaperCitationErrors?.forEach(report);
    const seen = new Set<string>();
    for (const link of metadata.sorapaperPostLinks ?? []) {
      const target = resolveTarget(link.href, source, directory);
      const match = target && published.get(target.slug);
      if (!target || !match) {
        if (link.wiki) report(`missing published Wiki target: ${target?.slug ?? link.href}`);
        continue;
      }
      if (link.wiki && target.heading && !match.headings.some(({ slug }) => slug === target.heading)) {
        report(`missing Wiki heading: ${target.slug}#${target.heading}`);
      }
      if (moment || post.data.draft || source === target.slug) continue;
      const sourceLinks = links.get(source)!;
      if (link.preview) {
        const mentions = sourceLinks.previews.get(match.post) ?? [];
        mentions.push(link.preview);
        sourceLinks.previews.set(match.post, mentions);
      }
      if (!link.id || seen.has(target.slug)) continue;
      seen.add(target.slug);
      sourceLinks.outgoing.push({ post: match.post, hash: target.hash });
      links.get(target.slug)!.incoming.push({ post, hash: "#" + encodeURIComponent(link.id) });
    }
  }
  return { links, errors, warnings };
}
