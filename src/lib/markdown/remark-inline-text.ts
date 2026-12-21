import type { Nodes } from "mdast";

export function textContent(node: Nodes): string {
  if (node.type === "text" || node.type === "inlineCode") return node.value ?? "";
  if (!("children" in node) || !Array.isArray(node.children)) return "";
  return node.children.map(textContent).join("").trim();
}

// Markdown represents inline HTML tags as siblings of the content they surround.
export function protectedTagAfter(value: string, protectedTag?: string) {
  const tag = /^<(\/?)(a|code|kbd|pre|script|style|textarea)(?=[\s>])/i.exec(value);
  if (!tag) return protectedTag;
  const name = tag[2].toLowerCase();
  if (tag[1]) return protectedTag === name ? undefined : protectedTag;
  return protectedTag ?? name;
}
