import { statSync } from "node:fs";
import { join } from "node:path";
import { navRoutes, spacePages } from "../config/types.ts";

export function normalizeBase(base = "/") {
  return "/" + base.trim().replace(/^\/+|\/+$/g, "");
}

/** Generated URLs may already include the deployment prefix. */
export function withBasePath(path: string, base: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const prefix = normalizeBase(base);
  if (prefix === "/" || (path.startsWith(prefix) && /^[/?#]|^$/.test(path.slice(prefix.length)))) return path;
  return prefix + path;
}

const routes = new Set([
  ...Object.values(navRoutes).map(path => path.split("#")[0].replace(/\/$/, "")),
  ...spacePages.map(page => "/" + page), "/series", "/sitemap-index.xml"
]);

function isRoute(path: string) {
  return routes.has(path.replace(/\/$/, "")) ||
    /^\/(?:posts\/[^.]+|(?:tags|categories|series|photos)\/[^/.]+|page\/\d+)\/?$/.test(path);
}

// An authored /tags/design/ may be a site route even when hosted at /tags.
// Keep already prefixed routes and downloads unless the original names a local file.
export function authoredPath(value: string, base: string, publicDir = "public") {
  const prefix = normalizeBase(base);
  const url = withBasePath(value, prefix);
  if (prefix === "/" || url !== value || !value.startsWith(prefix + "/")) return url;
  const path = value.split(/[?#]/, 1)[0];
  const stripped = path.slice(prefix.length);
  if (isRoute(path) && (stripped === "/" || !isRoute(stripped))) return prefix + value;
  try {
    const file = decodeURIComponent(path);
    if (!/[:\\\0]/.test(file) && !file.split("/").includes("..") &&
        statSync(join(publicDir, file), { throwIfNoEntry: false })?.isFile()) return prefix + value;
  } catch {
    // Doctor reports malformed escapes and inaccessible files with the source location.
  }
  return url;
}
