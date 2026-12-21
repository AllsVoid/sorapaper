import type { Link, Nodes, Root, Text } from "mdast";
import type { VFile } from "vfile";
import { postSlugPattern } from "../post-slug.ts";
import { protectedTagAfter } from "./remark-inline-text.ts";

function wikiLink(target: string): Link | undefined {
  const match = /^([^#|]+)(#[\p{L}\p{M}\p{N}_-]+)?(?:\|([^|]+))?$/u.exec(target);
  if (!match) return;

  const [, slug, fragment = "", alias] = match;
  const label = alias?.trim() ?? slug;
  if (!label || !postSlugPattern.test(slug)) return;

  return {
    type: "link",
    url: `/posts/${slug}/${fragment}`,
    data: { hProperties: { "data-wiki-link": "true" } },
    children: [{ type: "text", value: label }]
  };
}

function splitText(node: Text, source: string) {
  const { value, position } = node;
  if (!value.includes("[[") || (source && !position)) return [node];

  // Remark decodes escapes and entities. Pair candidates in order, since offsets may differ.
  const raw = source && position ? source.slice(position.start.offset, position.end.offset) : value;
  const originals = raw.replace(/\\\\/g, "").match(/\\?\[\\?\[[^\[\]\r\n]*\]\\?\]/g) ?? [];
  const matches = [...value.matchAll(/\[\[([^\[\]\r\n]*)\]\]/g)];
  if (originals.length !== matches.length) return [node];

  const children: (Text | Link)[] = [];
  let start = 0;
  for (const [index, match] of matches.entries()) {
    const end = match.index + match[0].length;
    if (originals[index].includes("\\") || ["!", "["].includes(value[match.index - 1]) || value[end] === "]") continue;
    const link = wikiLink(match[1]);
    if (!link) continue;

    if (start < match.index) children.push({ type: "text", value: value.slice(start, match.index) });
    children.push(link);
    start = end;
  }
  if (!start) return [node];
  if (start < value.length) children.push({ type: "text", value: value.slice(start) });
  return children;
}

export default function remarkWikiLinks() {
  return (tree: Root, file?: VFile) => {
    const source = String(file?.value ?? "");

    function visit(node: Nodes) {
      if (!("children" in node) || node.type.startsWith("mdx") || node.data?.hName === "a") return;
      if (node.type === "link" || node.type === "linkReference") return;
      if (node.type === "containerDirective" && ["encrypted", "mermaid"].includes(node.name)) return;

      let protectedTag: string | undefined;
      node.children = node.children.flatMap((child) => {
        if (child.type === "html") {
          protectedTag = protectedTagAfter(child.value, protectedTag);
        } else if (!protectedTag) {
          if (child.type === "text") return splitText(child, source);
          visit(child);
        }
        return child;
      });
    }

    visit(tree);
  };
}
