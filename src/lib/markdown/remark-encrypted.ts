import type { Nodes, Root } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import type { VFile } from "vfile";

function getStringAttribute(node: ContainerDirective, key: string) {
  const value = node.attributes?.[key];
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  return trimmed || undefined;
}

function getDirectiveLabel(node: ContainerDirective) {
  const firstChild = node.children?.[0];

  if (
    firstChild?.type === "paragraph" &&
    firstChild.data?.directiveLabel &&
    firstChild.children?.length > 0
  ) {
    const title = firstChild.children
      .filter((child) => child.type === "text" || child.type === "inlineCode")
      .map((child) => child.value)
      .join("")
      .trim();

    node.children.shift();
    if (title) return title;
  }

  return undefined;
}

function transformEncryptedBlock(node: ContainerDirective) {
  const explicitKey = getStringAttribute(node, "key") ?? getStringAttribute(node, "keyId");
  const keyId = explicitKey ?? "default";
  const passphrase = getStringAttribute(node, "password") ?? getStringAttribute(node, "passphrase");
  const label = getDirectiveLabel(node);
  const hint = getStringAttribute(node, "hint") ?? label;

  node.data = {
    hName: "div",
    hProperties: {
      className: ["encrypted-block-source"],
      "data-encrypted-source": "true",
      "data-encrypted-key": keyId,
      ...(explicitKey ? { "data-encrypted-shared": "true" } : {}),
      ...(passphrase ? { "data-encrypted-passphrase": passphrase } : {}),
      ...(hint ? { "data-encrypted-hint": hint } : {})
    }
  };
}

export default function remarkEncrypted() {
  return (tree: Root, file: VFile) => {
    let blockCount = 0;
    function visit(node: Nodes, insideEncrypted = false, insideMermaid = false) {
      const directive = node.type === "containerDirective" ? node.name : undefined;
      if (node.type === "containerDirective" && node.name === "encrypted") {
        if (insideEncrypted) file.fail("Nested :::encrypted blocks are not supported.", node.position);
        if (insideMermaid) file.fail("Move :::encrypted outside :::mermaid, which publishes its source.", node.position);
        transformEncryptedBlock(node);
        blockCount++;
      }

      // Markdown resolves these across the entire document, outside the encrypted subtree.
      if (insideEncrypted && (node.type === "footnoteDefinition" || node.type === "definition")) {
        file.fail("Footnote and link definitions cannot be encrypted. Use inline content inside :::encrypted.", node.position);
      }

      if (!("children" in node)) return;
      for (const child of node.children) {
        visit(child, insideEncrypted || directive === "encrypted", insideMermaid || directive === "mermaid");
      }
    }

    visit(tree);
    file.data.sorapaperEncryptedCount = blockCount;
  };
}
