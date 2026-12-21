function getStringAttribute(node, key) {
  const value = node.attributes?.[key];
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  return trimmed || undefined;
}

function getDirectiveLabel(node) {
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

function fail(file, node, message) {
  file?.fail?.(message, node.position);
  throw new Error(message);
}

function transformEncryptedBlock(node) {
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
  return (tree, file) => {
    let blockCount = 0;
    function visit(node, insideEncrypted = false, insideMermaid = false) {
      const directive = node.type === "containerDirective" ? node.name : undefined;
      if (directive === "encrypted") {
        if (insideEncrypted) fail(file, node, "Nested :::encrypted blocks are not supported.");
        if (insideMermaid) fail(file, node, "Move :::encrypted outside :::mermaid, which publishes its source.");
        transformEncryptedBlock(node);
        blockCount++;
      }

      // Markdown resolves these across the entire document, outside the encrypted subtree.
      if (insideEncrypted && (node.type === "footnoteDefinition" || node.type === "definition")) {
        fail(file, node, "Footnote and link definitions cannot be encrypted. Use inline content inside :::encrypted.");
      }

      for (const child of node.children ?? []) {
        visit(child, insideEncrypted || directive === "encrypted", insideMermaid || directive === "mermaid");
      }
    }

    visit(tree);
    if (file?.data) file.data.sorapaperEncryptedCount = blockCount;
  };
}
