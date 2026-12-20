import { normalizeBase } from "./base-path.mjs";
import { getPostSlug, type BlogPost } from "./post-data.ts";

interface LinkDocument {
  post: BlogPost;
  headings: { slug: string }[];
  remarkPluginFrontmatter: {
    sorapaperPostLinks?: { href: string; wiki: boolean; id: string }[];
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
    links.set(slug, { outgoing: [], incoming: [] });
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
      if (post.data.draft || !link.id || source === target.slug || seen.has(target.slug)) continue;
      seen.add(target.slug);
      links.get(source)!.outgoing.push({ post: match.post, hash: target.hash });
      links.get(target.slug)!.incoming.push({ post, hash: "#" + encodeURIComponent(link.id) });
    }
  }
  return { links, errors, warnings };
}
