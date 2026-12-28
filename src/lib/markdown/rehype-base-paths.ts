import type { Nodes } from "hast";
import type { MdxJsxTextElement } from "mdast-util-mdx-jsx";
import { createPathResolver, normalizeBase } from "../base-path.ts";

const pathAttributes = new Map([
  ["a", ["href"]],
  ["img", ["src"]],
  ["figure", ["data-live-src", "data-live-photo-src", "dataLiveSrc", "dataLivePhotoSrc"]],
  ["div", ["data-photo-src", "data-video-src", "dataPhotoSrc", "dataVideoSrc"]],
  ["meting-js", ["url", "cover"]]
]);

export function staticMdxPath(node: Pick<MdxJsxTextElement, "name" | "attributes">) {
  const name = node.name === "a" ? "href" : node.name === "img" ? "src" : undefined;
  if (!name || !node.attributes.every(attr => attr.type === "mdxJsxAttribute")) return;
  const attribute = node.attributes.find(attr => attr.name === name);
  if (typeof attribute?.value === "string") return attribute;
}

export default function rehypeBasePaths({ base = "/", publicDir = "public" } = {}) {
  const prefix = normalizeBase(base);
  if (prefix === "/") return;
  const resolvePath = createPathResolver(prefix, publicDir);

  function visit(node: Nodes) {
    if ("attributes" in node) {
      const attr = staticMdxPath(node);
      if (typeof attr?.value === "string") attr.value = resolvePath(attr.value);
    }
    if (node.type === "element") {
      for (const name of pathAttributes.get(node.tagName) ?? []) {
        const value = node.properties[name];
        if (typeof value !== "string") continue;
        const wiki = name === "href" && (node.properties["data-wiki-link"] ?? node.properties.dataWikiLink) === "true";
        node.properties[name] = wiki && value.startsWith("/posts/") ? prefix + value : resolvePath(value);
      }
    }
    if ("children" in node) node.children.forEach(visit);
  }

  return visit;
}
