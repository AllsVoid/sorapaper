import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import { navRoutes, spacePages } from "../config/types.ts";
import { getRouteData } from "./site-routes.ts";

export function normalizeBase(base = "/") {
  return "/" + base.trim().replace(/^\/+|\/+$/g, "");
}

/** Generated URLs may already include the deployment prefix. */
export function withBasePath(path: string, base: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const prefix = normalizeBase(base);
  if (prefix === "/") return path;
  const encoded = new URL(prefix, "https://sorapaper.local").pathname;
  for (const candidate of [prefix, encoded]) {
    if (path.startsWith(candidate) && /^[/?#]|^$/.test(path.slice(candidate.length))) return path;
  }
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

// Resolve ambiguous links lazily, sharing a route snapshot only within a production build.
export function createPathResolver(base: string, publicDir = "public", routes?: ReadonlySet<string>) {
  function published() {
    if (routes) return routes;
    const current = getRouteData(resolve(publicDir, "..")).routes;
    if (process.env.NODE_ENV === "production") routes = current;
    return current;
  }
  return (value = "/") => authoredPath(value, base, publicDir, published);
}

// An authored /tags/about/ may be a real tag or the already prefixed About page.
export function authoredPath(value: string, base: string, publicDir = "public", published?: () => ReadonlySet<string>) {
  const prefix = normalizeBase(base);
  const url = withBasePath(value, prefix);
  if (prefix === "/" || url !== value || !value.startsWith(prefix + "/")) return url;
  const path = value.split(/[?#]/, 1)[0];
  const stripped = path.slice(prefix.length);
  if (isRoute(path)) {
    if (stripped === "/" || !isRoute(stripped)) return prefix + value;
    if (prefix === "/posts") {
      if (!stripped.startsWith("/posts/")) return prefix + value;
    } else {
      const available = published?.() ?? getRouteData(resolve(publicDir, "..")).routes;
      if (available.has(path.replace(/\/$/, "")) || !available.has(stripped.replace(/\/$/, ""))) return prefix + value;
    }
  }
  try {
    const file = decodeURIComponent(path);
    if (!/[:\\\0]/.test(file) && !file.split("/").includes("..") &&
        statSync(join(publicDir, file), { throwIfNoEntry: false })?.isFile()) return prefix + value;
  } catch {
    // Doctor reports malformed escapes and inaccessible files with the source location.
  }
  return url;
}
