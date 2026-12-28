import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";
import { htmlTags } from "./remark-inline-text.ts";

const excludedTags = ["pre", "code", "script", "style", "button", "svg", "math"];

// Count visible prose after encryption. Never fall back to a post's raw Markdown.
export function publicWordCount(node: Nodes): number {
  return countWords(node, []);
}

function countWords(node: Nodes, excluded: string[]): number {
  // Raw tags can span several nodes, including paragraphs nested between them.
  if (node.type === "raw") {
    for (const { name, closing } of htmlTags(node.value)) {
      if (!excludedTags.includes(name)) continue;
      const parent = excluded.at(-1);
      if (closing) {
        if (parent === name) excluded.pop();
      } else if (parent !== "script" && parent !== "style") {
        excluded.push(name);
      }
    }
    return 0;
  }
  if (node.type === "text") {
    if (excluded.length) return 0;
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
  for (const child of node.children) words += countWords(child, excluded);
  return words;
}

export default function rehypeWordCount() {
  return (tree: Root, file: VFile) => {
    const astro = file.data.astro ??= {};
    const frontmatter = astro.frontmatter ??= {};
    frontmatter.sorapaperWords = publicWordCount(tree);
  };
}
