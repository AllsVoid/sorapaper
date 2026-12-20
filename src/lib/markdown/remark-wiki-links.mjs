import { postSlugPattern } from "../post-slug.mjs";
import { protectedTagAfter } from "./remark-inline-text.mjs";

function wikiLink(target) {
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

function splitText(node, source) {
  const { value, position } = node;
  if (!value.includes("[[") || (source && !position)) return [node];

  // Remark decodes escapes and entities. Pair candidates in order, since offsets may differ.
  const raw = source ? source.slice(position.start.offset, position.end.offset) : value;
  const originals = raw.replace(/\\\\/g, "").match(/\\?\[\\?\[[^\[\]\r\n]*\]\\?\]/g) ?? [];
  const matches = [...value.matchAll(/\[\[([^\[\]\r\n]*)\]\]/g)];
  if (originals.length !== matches.length) return [node];

  const children = [];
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
  return (tree, file) => {
    const source = String(file?.value ?? "");

    function visit(node) {
      if (!node.children || node.type.startsWith("mdx") || node.data?.hName === "a") return;
      if (node.type === "link" || node.type === "linkReference") return;
      if (node.type === "containerDirective" && ["encrypted", "mermaid"].includes(node.name)) return;

      let protectedTag;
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
