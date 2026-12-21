import { open, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { imageMetadata } from "astro/assets/utils";
import { normalizeBase } from "../base-path.mjs";

async function readDimensions(publicDir, path) {
  try {
    const name = decodeURIComponent(path);
    if (/[:\\\0]/.test(name) || name.split("/").includes("..")) return;
    const root = await realpath(publicDir);
    const file = await realpath(join(root, name));
    const local = relative(root, file);
    if (isAbsolute(local) || local === ".." || local.startsWith(".." + sep)) return;

    // Probe only the header, even for large photos.
    const handle = await open(file, "r");
    try {
      const stat = await handle.stat();
      if (!stat.isFile()) return;
      const { buffer, bytesRead } = await handle.read(Buffer.alloc(Math.min(stat.size, 512 * 1024)));
      const { width, height } = await imageMetadata(buffer.subarray(0, bytesRead), file);
      if (Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0) {
        return { width, height };
      }
    } finally {
      await handle.close();
    }
  } catch {
    // Missing files, unsupported formats and malformed URLs retain their original markup.
  }
}

export default function rehypeImageDimensions({ base = "/", publicDir = "public" } = {}) {
  const prefix = normalizeBase(base);
  const start = prefix === "/" ? "/" : prefix + "/";

  return async (tree) => {
    const cache = new Map();

    async function enrich(node) {
      // MDX keeps literal JSX attributes separate from ordinary Markdown image properties.
      const attrs = node.attributes;
      if (attrs?.some((attr) => attr.type !== "mdxJsxAttribute")) return;
      const props = attrs ? Object.fromEntries(attrs.map(({ name, value }) => [name, value])) : node.properties;
      if (typeof props?.src !== "string" || "width" in props || "height" in props) return;
      const src = props.src;
      if (!src.startsWith(start) || src.startsWith("//")) return;
      const path = src.slice(start.length).split(/[?#]/, 1)[0];
      if (!path) return;
      if (!cache.has(path)) cache.set(path, await readDimensions(publicDir, path));
      const dimensions = cache.get(path);
      if (!dimensions) return;

      const additions = { ...dimensions, "data-intrinsic-size": "true" };
      if (!("loading" in props)) additions.loading = "lazy";
      if (!("decoding" in props)) additions.decoding = "async";
      if (attrs) {
        for (const [name, value] of Object.entries(additions)) {
          attrs.push({ type: "mdxJsxAttribute", name, value: String(value) });
        }
      } else {
        Object.assign(props, additions);
      }
    }

    const images = [];
    function visit(node) {
      if (node.tagName === "img" || (node.name === "img" && node.attributes)) images.push(node);
      node.children?.forEach(visit);
    }
    visit(tree);
    for (const image of images) await enrich(image);
  };
}
