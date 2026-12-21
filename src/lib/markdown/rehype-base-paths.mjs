import { normalizeBase, withBasePath } from "../base-path.mjs";

const pathAttributes = new Map([
  ["a", ["href"]],
  ["img", ["src"]],
  ["figure", ["data-live-src", "data-live-photo-src", "dataLiveSrc", "dataLivePhotoSrc"]],
  ["div", ["data-photo-src", "data-video-src", "dataPhotoSrc", "dataVideoSrc"]],
  ["meting-js", ["url", "cover"]]
]);

function isPostRoute(href, prefix, properties) {
  if (!href.startsWith("/posts/")) return false;
  if ((properties["data-wiki-link"] ?? properties.dataWikiLink) === "true") return true;
  if (prefix !== "/posts" || href.startsWith("/posts/posts/")) return false;

  // With base=/posts, keep the prefixed homepage and file downloads intact.
  const path = href.slice("/posts/".length).split(/[?#]/, 1)[0];
  return path.length > 0 && !path.includes(".");
}

export default function rehypeBasePaths({ base = "/" } = {}) {
  const prefix = normalizeBase(base);
  if (prefix === "/") return;

  function visit(node) {
    if (node.name === "img" && node.attributes?.every((attr) => attr.type === "mdxJsxAttribute")) {
      const src = node.attributes.find((attr) => attr.name === "src");
      if (typeof src?.value === "string") src.value = withBasePath(src.value, prefix);
    }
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
