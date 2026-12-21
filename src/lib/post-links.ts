import { normalizeBase } from "./base-path.ts";
import { getPostSlug, type BlogPost } from "./post-data.ts";

export interface PostLinkRecord {
  href: string;
  wiki: boolean;
  id: string;
  preview?: number;
}

interface LinkDocument {
  post: BlogPost;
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
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== origin || !path.startsWith(directory)) return;
    return {
      slug: path.slice(directory.length).replace(/\/$/, ""),
      hash: url.hash,
      heading: decodeURIComponent(url.hash.slice(1))
    };
  } catch {
    // Malformed ordinary URLs are reported by doctor. Wiki links must resolve below.
  }
}

export function indexPostLinks(documents: LinkDocument[], base = "/") {
  const directory = normalizeBase(base).replace(/\/$/, "") + "/posts/";
  const links = new Map<string, PostLinks>();
  const published = new Map<string, LinkDocument>();
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const doc of documents) {
    if (doc.post.data.draft) continue;
    const slug = getPostSlug(doc.post);
    published.set(slug, doc);
    links.set(slug, { outgoing: [], incoming: [], previews: new Map() });
  }

  for (const { post, remarkPluginFrontmatter: metadata } of documents) {
    const source = getPostSlug(post);
    const problems = post.data.draft ? warnings : errors;
    const report = (message: string) => problems.push(`${post.id}: ${message}`);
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
      if (post.data.draft || source === target.slug) continue;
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
