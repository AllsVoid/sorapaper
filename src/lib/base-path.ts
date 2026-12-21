export function normalizeBase(base = "/") {
  return "/" + base.trim().replace(/^\/+|\/+$/g, "");
}

/** Add the deployment prefix to root-relative assets, including authored URLs. */
export function withBasePath(path: string, base: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const prefix = normalizeBase(base);
  if (prefix === "/" || (path.startsWith(prefix) && /^[/?#]|^$/.test(path.slice(prefix.length)))) return path;
  return prefix + path;
}
