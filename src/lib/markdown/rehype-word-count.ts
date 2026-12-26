import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";

// Count visible prose after encryption. Never fall back to a post's raw Markdown.
export function publicWordCount(node: Nodes): number {
  if (node.type === "text") {
    return node.value.replace(/\p{Script=Han}/gu, " $& ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  }
  if (!("children" in node)) return 0;
  if (node.type === "element") {
    const props = node.properties;
    if (["pre", "code", "script", "style", "button", "svg", "math"].includes(node.tagName)
      || props["data-encrypted-block"] || props.dataEncryptedBlock || props["data-mermaid-block"]
      || props.dataMermaidBlock || props["aria-hidden"] === "true" || props.ariaHidden === "true"
      || "data-pagefind-ignore" in props || "dataPagefindIgnore" in props
      || (Array.isArray(props.className) && (props.className.includes("katex") || props.className.includes("code-window")))) return 0;
  }
  return node.children.reduce((sum, child) => sum + publicWordCount(child), 0);
}

export default function rehypeWordCount() {
  return (tree: Root, file: VFile) => {
    const astro = file.data.astro ??= {};
    const frontmatter = astro.frontmatter ??= {};
    frontmatter.sorapaperWords = publicWordCount(tree);
  };
}
