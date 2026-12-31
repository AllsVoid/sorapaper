import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import type { Nodes, Root } from "hast";
import { isSiteLink } from "../config/presentation.ts";

// Cards support prose, lists and links. Leave article directives, IDs and embeds out of the sidebar.
export async function renderSidebarCard(markdown: string, base: string) {
  const links: string[] = [];
  function visit(node: Nodes) {
    if (node.type === "element") {
      if (!["p", "em", "strong", "del", "br", "code", "ul", "ol", "li", "a"].includes(node.tagName)) {
        throw new Error("Unsupported Markdown in home.sidebar: " + node.tagName);
      }
      if (node.tagName === "a") {
        const href = node.properties.href;
        if (typeof href !== "string" || !isSiteLink(href)) throw new Error("Invalid link in home.sidebar");
        links.push(href);
        if (href.startsWith("/") && base !== "/") node.properties.href = base + href;
      }
    }
    if ("children" in node) node.children.forEach(visit);
  }
  const renderer = await createMarkdownProcessor({
    syntaxHighlight: false,
    remarkRehype: { allowDangerousHtml: false },
    rehypePlugins: [() => (tree: Root) => visit(tree)]
  });
  const { code } = await renderer.render(markdown);
  return { code, links };
}
