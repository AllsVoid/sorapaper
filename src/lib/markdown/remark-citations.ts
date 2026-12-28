import type { Element, ElementContent, Properties } from "hast";
import type { Node, Nodes, Root, Text } from "mdast";
import type { TextDirective } from "mdast-util-directive";
import type { VFile } from "vfile";
import type { LocaleCode, LocaleUiConfig } from "../../config/types.ts";
import { referencesSchema } from "../content-schema.ts";
import { momentPath } from "./rehype-moment-references.ts";
import { protectedTagAfter } from "./remark-inline-text.ts";

type Labels = LocaleUiConfig["citations"];
interface Citation {
  reference: ReturnType<typeof referencesSchema.parse>[number];
  number: number;
  occurrences: number;
}

interface Bibliography extends Node {
  type: "bibliography";
}

declare module "mdast" {
  interface RootContentMap {
    bibliography: Bibliography;
  }
}

function element(tagName: string, properties: Properties, ...children: (string | ElementContent)[]): Element {
  return {
    type: "element",
    tagName,
    properties,
    children: children.map((child) => typeof child === "string" ? { type: "text", value: child } : child)
  };
}

function referenceItem({ reference, number, occurrences }: Citation, labels: Labels) {
  const { title, url, author, year } = reference;
  const metadata = [author, year].filter(Boolean).join(" · ");
  const links = Array.from({ length: occurrences }, (_, index) => {
    const occurrence = index + 1;
    const label = labels.back.replaceAll("{number}", String(number)).replaceAll("{occurrence}", String(occurrence));
    return element("a", {
      href: `#cite:${number}:${occurrence}`,
      className: ["citation-back"],
      "aria-label": label,
      title: label
    }, occurrences === 1 ? "↩" : `↩${occurrence}`);
  });

  return element("li", { id: `ref:${number}`, tabIndex: -1 },
    element("a", { href: url }, title), metadata ? ` · ${metadata}` : "", ...links);
}

function bibliography(citations: Map<string, Citation>, labels: Labels): Bibliography {
  return {
    type: "bibliography",
    data: {
      hName: "section",
      hProperties: {
        className: ["references"],
        "aria-labelledby": "references:title",
        "data-pagefind-ignore": ""
      },
      hChildren: [
        element("div", { id: "references:title", role: "heading", "aria-level": 2 }, labels.title),
        element("ol", {}, ...Array.from(citations.values(), (citation) => referenceItem(citation, labels)))
      ]
    }
  };
}

const literalContexts = new Set(["heading", "footnoteDefinition", "link", "linkReference", "image", "imageReference"]);

export default function remarkCitations({ labels, momentLocale = "en" }: {
  labels: Record<LocaleCode, Labels>;
  momentLocale?: LocaleCode;
}) {
  return (tree: Root, file: VFile) => {
    const frontmatter = file.data.astro?.frontmatter;
    if (!frontmatter) file.fail("Expected Astro frontmatter for citations.");
    const { references: rawReferences = [] } = frontmatter;
    const parsed = referencesSchema.safeParse(rawReferences);
    if (!parsed.success) {
      frontmatter.sorapaperCitationErrors = parsed.error.issues.map(({ path, message }) =>
        `references.${path.join(".")} ${message}`
      );
      return;
    }
    const references = new Map(parsed.data.map((reference) => [reference.id, reference]));
    const citations = new Map<string, Citation>();
    const errors: string[] = [];
    const locale = frontmatter.lang ?? (momentPath(file) ? momentLocale : "en");
    const copy = labels[locale === "zh" ? "zh" : "en"];

    function cite(node: TextDirective, encrypted: boolean, literal: boolean): Text | TextDirective {
      const line = node.position?.start.line;
      const report = (message: string) => errors.push(line ? `Line ${line}: ${message}` : message);
      if (encrypted) {
        report("Citations cannot appear inside :::encrypted. Use an inline link instead.");
        return { type: "text", value: "" };
      }
      if (literal) {
        if (!node.position) file.fail("Expected a source position for a literal citation.");
        return { type: "text", value: String(file.value).slice(node.position.start.offset, node.position.end.offset) };
      }
      const [child] = node.children;
      if (node.children.length !== 1 || child.type !== "text" || Object.keys(node.attributes ?? {}).length) {
        report("Expected a plain reference ID in :cite[id] without attributes.");
        return { type: "text", value: "" };
      }
      const id = child.value;
      const reference = references.get(id);
      if (!reference) {
        report(`Unknown reference ID "${id}" in :cite. Check frontmatter references.`);
        return { type: "text", value: "" };
      }
      const citation = citations.get(id) ?? { reference, number: citations.size + 1, occurrences: 0 };
      citations.set(id, citation);
      const { number } = citation;
      const occurrence = ++citation.occurrences;
      node.data = {
        hName: "sup",
        hProperties: { className: ["citation"], "data-pagefind-ignore": "" },
        hChildren: [element("a", {
          id: `cite:${number}:${occurrence}`,
          href: `#ref:${number}`,
          "aria-label": `${copy.title} [${number}] ${reference.title}`
        }, `[${number}]`)]
      };
      return node;
    }

    function visit(parent: Nodes, encrypted = false, literal = false) {
      if (!("children" in parent)) return;
      encrypted ||= parent.type === "containerDirective" && parent.name === "encrypted";
      literal ||= literalContexts.has(parent.type) || parent.data?.hName === "a" ||
        ((parent.type === "mdxJsxFlowElement" || parent.type === "mdxJsxTextElement") &&
          ["a", "code", "kbd", "pre", "script", "style", "textarea"].includes(parent.name ?? ""));
      let protectedTag: string | undefined;
      parent.children.forEach((node, index) => {
        if (node.type === "html") {
          protectedTag = protectedTagAfter(node.value, protectedTag);
        } else if (node.type === "textDirective" && node.name === "cite") {
          parent.children[index] = cite(node, encrypted, literal || Boolean(protectedTag));
        } else {
          visit(node, encrypted, literal || Boolean(protectedTag));
        }
      });
    }

    visit(tree);
    if (errors.length) frontmatter.sorapaperCitationErrors = errors;
    if (citations.size) tree.children.push(bibliography(citations, copy));
  };
}
