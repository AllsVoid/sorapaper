import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";
import { protectedTagAfter } from "./remark-inline-text.ts";

const excludedTags = ["pre", "code", "script", "style", "button", "svg", "math"];

// Count visible prose after encryption. Never fall back to a post's raw Markdown.
export function publicWordCount(node: Nodes): number {
  if (node.type === "text") {
    return node.value.replace(/\p{Script=Han}/gu, " $& ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  }
  if (!("children" in node)) return 0;
  const tag = node.type === "element" ? node.tagName : "name" in node ? node.name : undefined;
  if (tag && excludedTags.includes(tag)) return 0;
  if (node.type === "element") {
    const props = node.properties;
    if (props["data-encrypted-block"] || props.dataEncryptedBlock || props["data-mermaid-block"]
      || props.dataMermaidBlock || props["aria-hidden"] === "true" || props.ariaHidden === "true"
      || "data-pagefind-ignore" in props || "dataPagefindIgnore" in props
      || (Array.isArray(props.className) && (props.className.includes("katex") || props.className.includes("code-window")))) return 0;
  }
  let words = 0;
  let protectedTag: string | undefined;
  for (const child of node.children) {
    if (child.type === "raw") protectedTag = protectedTagAfter(child.value, protectedTag, excludedTags);
    else if (!protectedTag) words += publicWordCount(child);
  }
  return words;
}

export default function rehypeWordCount() {
  return (tree: Root, file: VFile) => {
    const astro = file.data.astro ??= {};
    const frontmatter = astro.frontmatter ??= {};
    frontmatter.sorapaperWords = publicWordCount(tree);
  };
}
