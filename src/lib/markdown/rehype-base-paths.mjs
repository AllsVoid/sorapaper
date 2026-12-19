import { withBasePath } from "../base-path.mjs";

const pathAttributes = new Map([
  ["a", ["href"]],
  ["img", ["src"]],
  ["figure", ["data-live-src", "data-live-photo-src"]],
  ["div", ["data-photo-src", "data-video-src"]],
  ["meting-js", ["url", "cover"]]
]);

export default function rehypeBasePaths({ base = "/" } = {}) {
  if (base === "/") return;

  function visit(node) {
    const attributes = pathAttributes.get(node.tagName);
    if (attributes && node.properties) {
      for (const name of attributes) {
        const value = node.properties[name];
        if (typeof value === "string") node.properties[name] = withBasePath(value, base);
      }
    }
    node.children?.forEach(visit);
  }

  return visit;
}
