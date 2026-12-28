import type { Nodes } from "mdast";

export function textContent(node: Nodes): string {
  if (node.type === "text" || node.type === "inlineCode") return node.value ?? "";
  if (!("children" in node) || !Array.isArray(node.children)) return "";
  return node.children.map(textContent).join("").trim();
}

const literalTags = ["a", "code", "kbd", "pre", "script", "style", "textarea"];

export function* htmlTags(value: string) {
  // Skip comments, CDATA and quoted attributes that contain tag-like text.
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([a-z][\w:-]*)(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?\/?>/gi;
  for (const [raw, closing, name] of value.matchAll(pattern)) {
    if (name && !raw.endsWith("/>")) yield { raw, name: name.toLowerCase(), closing: Boolean(closing) };
  }
}

// Inline tags surround siblings. A complete HTML block in one node must not hide later siblings.
export function protectedTagAfter(value: string, protectedTag?: string, tags = literalTags) {
  const tag = htmlTags(value).next().value;
  if (!tag || tag.raw !== value || !tags.includes(tag.name)) return protectedTag;
  if (tag.closing) return protectedTag === tag.name ? undefined : protectedTag;
  return protectedTag ?? tag.name;
}
