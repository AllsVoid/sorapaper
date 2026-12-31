import { open, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { imageMetadata } from "astro/assets/utils";
import type { Element, Nodes, Properties, Root } from "hast";
import type { MdxJsxFlowElementHast, MdxJsxTextElementHast } from "mdast-util-mdx-jsx";
import { normalizeBase } from "../base-path.ts";
import { readPhotoExif } from "../photo-exif.ts";

type ImageNode = Element | MdxJsxFlowElementHast | MdxJsxTextElementHast;

export async function inspectLocalImage(publicDir: string, path: string, includeExif = false) {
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
      const header = buffer.subarray(0, bytesRead);
      const { width, height } = await imageMetadata(header, file);
      if (Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0) {
        return { size: { width, height }, details: includeExif ? await readPhotoExif(header) : undefined };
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

  return async (tree: Root) => {
    const cache = new Map<string, { width: number; height: number } | undefined>();

    async function enrich(node: ImageNode) {
      // MDX keeps literal JSX attributes separate from ordinary Markdown image properties.
      let props: Record<string, unknown>;
      if (node.type === "element") {
        props = node.properties;
      } else {
        if (!node.attributes.every((attr) => attr.type === "mdxJsxAttribute")) return;
        props = Object.fromEntries(node.attributes.map(({ name, value }) => [name, value]));
      }
      if (typeof props?.src !== "string" || "width" in props || "height" in props) return;
      const src = props.src;
      if (!src.startsWith(start) || src.startsWith("//")) return;
      const path = src.slice(start.length).split(/[?#]/, 1)[0];
      if (!path) return;
      if (!cache.has(path)) cache.set(path, (await inspectLocalImage(publicDir, path))?.size);
      const dimensions = cache.get(path);
      if (!dimensions) return;

      const additions: Properties = { ...dimensions, "data-intrinsic-size": "true" };
      if (!("loading" in props)) additions.loading = "lazy";
      if (!("decoding" in props)) additions.decoding = "async";
      if (node.type !== "element") {
        for (const [name, value] of Object.entries(additions)) {
          node.attributes.push({ type: "mdxJsxAttribute", name, value: String(value) });
        }
      } else {
        Object.assign(props, additions);
      }
    }

    const images: ImageNode[] = [];
    function visit(node: Nodes) {
      if ((node.type === "element" && node.tagName === "img") ||
          ("attributes" in node && node.name === "img")) images.push(node);
      if ("children" in node) node.children.forEach(visit);
    }
    visit(tree);
    for (const image of images) await enrich(image);
  };
}
