import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";
import { momentPath } from "./rehype-moment-references.ts";
import { htmlTags } from "./remark-inline-text.ts";

const excludedTags = ["pre", "code", "script", "style", "button", "svg", "math"];

// Count visible prose after encryption. Never fall back to a post's raw Markdown.
export function publicWordCount(node: Nodes): number {
  let words = 0;
  visitProse(node, [], text => {
    words += text.replace(/\p{Script=Han}/gu, " $& ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  });
  return words;
}

function visitProse(node: Nodes, excluded: string[], accept: (text: string) => void, summary = false) {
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
    return;
  }
  if (node.type === "text") {
    if (!excluded.length) accept(node.value);
    return;
  }
  if (!("children" in node)) return;
  const tag = node.type === "element" ? node.tagName : "name" in node ? node.name : undefined;
  if (tag && excludedTags.includes(tag)) return;
  if (node.type === "element") {
    const props = node.properties;
    if (summary && ("dataFootnotes" in props || "dataFootnoteRef" in props || props.hidden
      || (Array.isArray(props.className) && props.className.includes("references")))) return;
    if (props["data-encrypted-block"] || props.dataEncryptedBlock || props["data-mermaid-block"]
      || props.dataMermaidBlock || props["aria-hidden"] === "true" || props.ariaHidden === "true"
      || "data-pagefind-ignore" in props || "dataPagefindIgnore" in props
      || (Array.isArray(props.className) && (props.className.includes("katex") || props.className.includes("code-window")))) return;
  }
  for (const child of node.children) visitProse(child, excluded, accept, summary);
  if (summary && tag && /^(p|br|li|h[1-6]|td|th)$/.test(tag)) accept(" ");
}

export function rehypeMomentSummary() {
  return (tree: Root, file: VFile) => {
    if (!momentPath(file)) return;
    const astro = file.data.astro ??= {};
    const frontmatter = astro.frontmatter ??= {};
    const parts: string[] = [];
    visitProse(tree, [], text => parts.push(text), true);
    const chars = Array.from(parts.join("").replace(/\s+/g, " ").trim());
    const limit = 55;
    let excerpt = chars.slice(0, limit).join("");
    if (chars.length > limit) {
      if (/\w/.test(chars[limit])) excerpt = excerpt.replace(/\s+\w+$/, "");
      excerpt = excerpt.trimEnd() + "…";
    }
    frontmatter.sorapaperMomentSummary = excerpt;
  };
}

export default function rehypeWordCount() {
  return (tree: Root, file: VFile) => {
    const astro = file.data.astro ??= {};
    const frontmatter = astro.frontmatter ??= {};
    frontmatter.sorapaperWords = publicWordCount(tree);
  };
}
