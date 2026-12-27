import type { Nodes } from "mdast";

export function textContent(node: Nodes): string {
  if (node.type === "text" || node.type === "inlineCode") return node.value ?? "";
  if (!("children" in node) || !Array.isArray(node.children)) return "";
  return node.children.map(textContent).join("").trim();
}

const literalTags = ["a", "code", "kbd", "pre", "script", "style", "textarea"];

// Inline tags surround siblings. A complete HTML block in one node must not hide later siblings.
export function protectedTagAfter(value: string, protectedTag?: string, tags = literalTags) {
  const tag = /^<(\/?)([a-z]+)(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?>$/i.exec(value);
  if (!tag) return protectedTag;
  const name = tag[2].toLowerCase();
  if (!tags.includes(name)) return protectedTag;
  if (tag[1]) return protectedTag === name ? undefined : protectedTag;
  return protectedTag ?? name;
}
