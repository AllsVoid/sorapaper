import { slug as githubSlug } from "github-slugger";

export const postSlugPattern = /^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*(?:\/[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)*$/u;

// Node's glob is case-insensitive on Windows, unlike Astro's content loader.
export function isContentFile(entry: string, allowMdx: boolean) {
  return (entry.endsWith(".md") || (allowMdx && entry.endsWith(".mdx"))) &&
    !entry.split(/[\\/]/).some(part => part.startsWith("."));
}

// Match Astro's glob loader for filenames and the schema's trim for explicit slugs.
export function resolvePostSlug(entry: string, slug?: unknown) {
  if (typeof slug === "string") return slug.trim();
  return entry.replace(/\.mdx?$/, "").split(/[\\/]/).map(part => githubSlug(part)).join("/").replace(/\/index$/, "");
}

export function assertPostSlugAvailable(id: string, entry: string, previous?: string) {
  if (previous !== undefined && previous !== entry) {
    throw new Error(`Duplicate post slug "${id}" in "${previous}" and "${entry}".`);
  }
}
