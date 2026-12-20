import { normalizeBase, withBasePath } from "../base-path.mjs";

const pathAttributes = new Map([
  ["a", ["href"]],
  ["img", ["src"]],
  ["figure", ["data-live-src", "data-live-photo-src"]],
  ["div", ["data-photo-src", "data-video-src"]],
  ["meting-js", ["url", "cover"]]
]);

function isPostRoute(href, prefix, properties) {
  if (!href.startsWith("/posts/")) return false;
  if (properties["data-wiki-link"] === "true") return true;
  if (prefix !== "/posts" || href.startsWith("/posts/posts/")) return false;

  // With base=/posts, keep the prefixed homepage and file downloads intact.
  const path = href.slice("/posts/".length).split(/[?#]/, 1)[0];
  return path.length > 0 && !path.includes(".");
}

export default function rehypeBasePaths({ base = "/" } = {}) {
  const prefix = normalizeBase(base);
  if (prefix === "/") return;

  function visit(node) {
    const attributes = pathAttributes.get(node.tagName);
    if (attributes && node.properties) {
      for (const name of attributes) {
        const value = node.properties[name];
        if (typeof value !== "string") continue;
        const postRoute = name === "href" && isPostRoute(value, prefix, node.properties);
        node.properties[name] = postRoute ? prefix + value : withBasePath(value, prefix);
      }
    }
    node.children?.forEach(visit);
  }

  return visit;
}
