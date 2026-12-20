import { referencesSchema } from "../content-schema.ts";
import { protectedTagAfter } from "./remark-inline-text.mjs";

function element(tagName, properties, ...children) {
  return {
    type: "element",
    tagName,
    properties,
    children: children.map((child) => typeof child === "string" ? { type: "text", value: child } : child)
  };
}

function referenceItem({ reference, number, occurrences }, labels) {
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

function bibliography(citations, labels) {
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

export default function remarkCitations({ labels }) {
  return (tree, file) => {
    const frontmatter = file.data.astro.frontmatter;
    const { references: rawReferences = [] } = frontmatter;
    const parsed = referencesSchema.safeParse(rawReferences);
    if (!parsed.success) {
      frontmatter.sorapaperCitationErrors = parsed.error.issues.map(({ path, message }) =>
        `references.${path.join(".")} ${message}`
      );
      return;
    }
    const references = new Map(parsed.data.map((reference) => [reference.id, reference]));
    const citations = new Map();
    const errors = [];
    const copy = labels[frontmatter.lang === "zh" ? "zh" : "en"];

    function cite(node, encrypted, literal) {
      const line = node.position?.start.line;
      const report = (message) => errors.push(line ? `Line ${line}: ${message}` : message);
      if (encrypted) {
        report("Citations cannot appear inside :::encrypted. Use an inline link instead.");
        return { type: "text", value: "" };
      }
      if (literal) {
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

    function visit(parent, encrypted = false, literal = false) {
      if (!parent.children) return;
      encrypted ||= parent.type === "containerDirective" && parent.name === "encrypted";
      literal ||= literalContexts.has(parent.type) || parent.data?.hName === "a" ||
        (parent.type.startsWith("mdxJsx") && ["a", "code", "kbd", "pre", "script", "style", "textarea"].includes(parent.name));
      let protectedTag;
      parent.children.forEach((node, index) => {
        if (node.type === "html") {
          protectedTag = protectedTagAfter(node.value, protectedTag);
        } else if (node.type === "textDirective" && node.name === "cite") {
          parent.children[index] = cite(node, encrypted, literal || protectedTag);
        } else {
          visit(node, encrypted, literal || protectedTag);
        }
      });
    }

    visit(tree);
    if (errors.length) frontmatter.sorapaperCitationErrors = errors;
    if (citations.size) tree.children.push(bibliography(citations, copy));
  };
}
