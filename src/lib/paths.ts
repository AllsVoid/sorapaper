import { themeConfig } from "@/config/theme";
import { normalizeBase, withBasePath } from "./base-path.mjs";

export function getBasePath() {
  const base = normalizeBase(themeConfig.site.base);
  return base === "/" ? "" : base;
}

// Routes always start at the site root, even if their first segment matches site.base.
export function routePath(path: string) {
  return getBasePath() + path;
}

export function withBase(path = "/") {
  return withBasePath(path, themeConfig.site.base);
}

export function withoutBase(path = "/") {
  const base = getBasePath();
  if (!base || (path !== base && !path.startsWith(base + "/"))) return path;

  const nextPath = path.slice(base.length);
  return nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
}

export function absoluteUrl(path = "/") {
  return new URL(withBase(path), themeConfig.site.url).toString();
}
