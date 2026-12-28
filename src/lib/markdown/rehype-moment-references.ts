import type { Nodes, Root } from "hast";
import type { VFile } from "vfile";

export function momentPath(file: VFile) {
  return file.path?.replaceAll("\\", "/").match(/(?:^|\/)src\/content\/moments\/(.+)$/)?.[1];
}

// Scope both ends before encryption can separate a footnote from its reference.
export default function rehypeMomentReferences() {
  return (tree: Root, file: VFile) => {
    const path = momentPath(file);
    if (!path) return;
    const prefix = "sp:moment:" + Buffer.from(path).toString("base64url") + ":";

    function visit(node: Nodes, section?: "footnotes" | "references") {
      if (node.type !== "element") return;
      const props = node.properties;
      const { id, href } = props;
      const classes = Array.isArray(props.className) ? props.className : [];
      if (node.tagName === "section" && props.dataFootnotes) section = "footnotes";
      if (node.tagName === "section" && classes.includes("references") && props["aria-labelledby"] === "references:title") {
        section = "references";
        props["aria-labelledby"] = prefix + "references:title";
      }
      const footnote = "dataFootnoteRef" in props;
      const citation = node.tagName === "a" && typeof id === "string" && id.startsWith("cite:");
      const target = section === "footnotes" && (id === "footnote-label" || String(id).startsWith("user-content-fn-")) ||
        section === "references" && (id === "references:title" || String(id).startsWith("ref:"));
      if (typeof id === "string" && (footnote || citation || target)) props.id = prefix + id;
      // A heading can also be named "footnote-label". Leave authored links alone.
      if (footnote || citation || "dataFootnoteBackref" in props || classes.includes("citation-back")) {
        if (typeof href === "string" && href.startsWith("#")) props.href = "#" + prefix + href.slice(1);
      }
      if (footnote) props.ariaDescribedBy = [prefix + "footnote-label"];
      node.children.forEach(child => visit(child, section));
    }
    tree.children.forEach(child => visit(child));
  };
}
