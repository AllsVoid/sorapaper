import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import type { Element, Root } from "hast";
import type { MdxJsxAttribute, MdxJsxFlowElementHast } from "mdast-util-mdx-jsx";
import remarkDirective from "remark-directive";
import remarkCallouts from "./remark-callouts.ts";
import remarkEncrypted from "./remark-encrypted.ts";
import rehypeBasePaths from "./rehype-base-paths.ts";
import rehypeEncrypted from "./rehype-encrypted.ts";
import rehypeImageDimensions from "./rehype-image-dimensions.ts";

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  remarkPlugins: [remarkDirective, remarkEncrypted, remarkCallouts],
  rehypePlugins: [[rehypeBasePaths, { base: "/blog" }], [rehypeImageDimensions, { base: "/blog" }], rehypeEncrypted]
});

test("sizes public Markdown images, gallery items and Live Photo fallbacks after base rewriting", async () => {
  const { code } = await processor.render(`![Sky](/covers/sky.svg?v=1#sky)

::::gallery
:::img{src="/blog/covers/sky.svg" loading="eager" decoding="sync"}
:::
:::img{src="/photos/livephoto-test.jpg" live="/photos/livephoto-test.mov"}
:::
::::`);
  const images = code.match(/<img [^>]+>/g);
  assert.ok(images);
  assert.equal(images.length, 3);
  assert.match(images[0], /src="\/blog\/covers\/sky.svg\?v=1#sky".*loading="lazy".*decoding="async"/);
  assert.match(images[1], /src="\/blog\/covers\/sky.svg".*loading="eager".*decoding="sync"/);
  for (const image of images.slice(0, 2)) assert.match(image, /width="640" height="360" data-intrinsic-size="true"/);
  assert.match(images[2], /live-photo-fallback.*width="480" height="270"/);
});

test("keeps encrypted image paths and dimensions private", async () => {
  const { code } = await processor.render(`:::encrypted{password="example"}
![Sky](/covers/sky.svg)
:::`);
  assert.match(code, /data-encrypted-payload/);
  assert.doesNotMatch(code, /sky\.svg|data-intrinsic-size|<img/);
});

test("handles literal MDX images while respecting author sizing, expressions and spreads", async () => {
  const src: MdxJsxAttribute = { type: "mdxJsxAttribute", name: "src", value: "/covers/sky.svg" };
  const image = (attributes: MdxJsxFlowElementHast["attributes"]): MdxJsxFlowElementHast =>
    ({ type: "mdxJsxFlowElement", name: "img", attributes, children: [] });
  const literal = image([{ ...src }, { type: "mdxJsxAttribute", name: "loading", value: "eager" }]);
  const skipped = [
    image([{ ...src }, { type: "mdxJsxAttribute", name: "width", value: "100" }]),
    image([{ ...src, value: { type: "mdxJsxAttributeValueExpression", value: "url" } }]),
    image([src, { type: "mdxJsxExpressionAttribute", value: "...props" }]),
    { type: "element", tagName: "img", properties: { src: "/blog/covers/sky.svg", height: 90 }, children: [] }
  ] satisfies [...MdxJsxFlowElementHast[], Element];
  const tree: Root = { type: "root", children: [literal, ...skipped] };
  rehypeBasePaths({ base: "/blog" })?.(tree);
  assert.equal(skipped[0].attributes[0].value, "/blog/covers/sky.svg");
  assert.equal(skipped[2].attributes[0].value, "/covers/sky.svg");
  const original = structuredClone(skipped);
  await rehypeImageDimensions({ base: "/blog" })(tree);
  assert.deepEqual(skipped, original);
  assert.ok(literal.attributes.every((attr) => attr.type === "mdxJsxAttribute"));
  assert.deepEqual(Object.fromEntries(literal.attributes.map(({ name, value }) => [name, value])), {
    src: "/blog/covers/sky.svg", width: "640", height: "360", loading: "eager", decoding: "async",
    "data-intrinsic-size": "true"
  });
});

test("ignores missing, invalid, external and out-of-tree paths", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "sorapaper-images-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const publicDir = join(dir, "public");
  await mkdir(publicDir);
  const svg = '<svg viewBox="0 0 12 8"></svg>';
  await writeFile(join(dir, "private.svg"), svg);
  await writeFile(join(publicDir, "a b.svg"), svg);
  await writeFile(join(publicDir, "broken.png"), "invalid");
  const images = [
    "/missing.png", "/broken.png", "/bad%zz.png", "../private.svg", "/../private.svg",
    "/%2e%2e/private.svg", "/..%5cprivate.svg", "//a%20b.svg",
    "https://example.org/a%20b.svg", "data:image/svg+xml,abc"
  ].map((src): Element => ({ type: "element", tagName: "img", properties: { src }, children: [] }));
  const original = structuredClone(images);
  const valid: Element = { type: "element", tagName: "img", properties: { src: "/a%20b.svg" }, children: [] };
  await rehypeImageDimensions({ publicDir })({ type: "root", children: [...images, valid] });
  assert.deepEqual(images, original);
  assert.equal(valid.properties.width, 12);
  assert.equal(valid.properties.height, 8);

  await t.test("rejects symlinks leaving public", async (t) => {
    try {
      await symlink(dir, join(publicDir, "outside"), "junction");
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EPERM") return t.skip("Creating symlinks is not permitted");
      throw error;
    }
    const image: Element = { type: "element", tagName: "img", properties: { src: "/outside/private.svg" }, children: [] };
    await rehypeImageDimensions({ publicDir })({ type: "root", children: [image] });
    assert.deepEqual(image.properties, { src: "/outside/private.svg" });
  });
});
