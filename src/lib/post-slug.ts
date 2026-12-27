import { slug as githubSlug } from "github-slugger";

export const postSlugPattern = /^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*(?:\/[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)*$/u;

// Match Astro's glob loader for filenames and the schema's trim for explicit slugs.
export function resolvePostSlug(entry: string, slug?: unknown) {
  if (typeof slug === "string") return slug.trim();
  return entry.replace(/\.mdx?$/, "").split(/[\\/]/).map(part => githubSlug(part)).join("/").replace(/\/index$/, "");
}

export function registerPostSlug(owners: Map<string, string>, entry: string, slug?: unknown) {
  const id = resolvePostSlug(entry, slug);
  const previous = owners.get(id);
  if (previous !== undefined && previous !== entry) {
    throw new Error(`Duplicate post slug "${id}" in "${previous}" and "${entry}".`);
  }
  owners.set(id, entry);
  return id;
}
