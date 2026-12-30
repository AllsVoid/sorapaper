import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor, unified } from "@astrojs/markdown-remark";
import type { Element, Root } from "hast";
import type { Root as MarkdownRoot } from "mdast";
import remarkDirective from "remark-directive";
import { VFile } from "vfile";
import remarkEncrypted from "./remark-encrypted.ts";
import remarkCallouts from "./remark-callouts.ts";
import remarkMediaEmbeds from "./remark-media-embeds.ts";
import remarkMermaid from "./remark-mermaid.ts";
import rehypeBasePaths from "./rehype-base-paths.ts";
import rehypeEncrypted from "./rehype-encrypted.ts";
import rehypePostLinks from "./rehype-post-links.ts";
import rehypeWordCount, { rehypeMomentSummary } from "./rehype-word-count.ts";

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  remarkPlugins: [remarkDirective, remarkEncrypted, remarkCallouts, remarkMediaEmbeds, remarkMermaid],
  rehypePlugins: [[rehypeBasePaths, { base: "/blog" }], rehypeEncrypted, rehypeMomentSummary, rehypeWordCount]
});

test("moment excerpts keep only public prose and avoid splitting words and emoji", async () => {
  async function excerpt(markdown: string) {
    const { metadata } = await processor.render(markdown, {
      fileURL: pathToFileURL("src/content/moments/day.md"), frontmatter: {}
    });
    return metadata.frontmatter.sorapaperMomentSummary;
  }
  const encrypted = ':::encrypted{password="secret"}\nPrivate text\n:::';
  assert.equal(await excerpt(encrypted), "");
  assert.equal(await excerpt("**Before**\n\n" + encrypted + "\n\n[After](/)"), "Before After");
  assert.equal(await excerpt("图".repeat(54) + "🌅日落"), "图".repeat(54) + "🌅…");
  assert.equal(await excerpt("A".repeat(51) + " evening"), "A".repeat(51) + "…");
});

test("stats count mixed public prose after encryption and exclude code and diagrams", async () => {
  const { metadata } = await processor.render([
    "你好Astro 7 **world**. `ignore inline code`", "",
    "~~~ts", "const hidden = 1;", "~~~", "",
    ":::mermaid", "graph TD", "  A --> B", ":::", "",
    ':::encrypted{password="test-password"}', "A private paragraph", ":::"
  ].join("\n"));
  assert.equal(metadata.frontmatter.sorapaperWords, 5);
});

test("Markdown and MDX stats skip code and graphics but count link text and following prose", async () => {
  const mdx = await unified({
    remarkPlugins: [remarkDirective, remarkEncrypted],
    rehypePlugins: [rehypeEncrypted, rehypeWordCount]
  }).createMdxRenderer!({ syntaxHighlight: false }, { optimize: false });
  for (const [source, expected] of [
    ["Intro `ignore this code`.", 1],
    ["Intro <code>ignore this code</code>.", 1],
    ['Intro <code class="ts">ignore **this** code</code> after.', 2],
    ["Intro <code>ignore <code>more</code> still hidden</code> after", 2],
    ['[Read this](/posts/) <a href="/">link <code>skip</code> label</a>.', 4],
    ["Intro\n\n<pre>\n  <code>ignore this code</code>\n  also ignored\n</pre>\n\nAfter", 2],
    ["Intro\n\n<svg />\n\nafter\n\nmore and more", 5],
    ['Intro <svg aria-label="a > b" /> [Read this](/posts/) after.', 4],
    ["Intro\n\n<svg>\n\n<g>\n<svg />\n</g>\n</svg>\n\nafter", 2],
    ["Intro\n\n<svg>\n\n<text>hidden</text>\n</svg>\n\n[Read this](/posts/) after", 4],
    ['Public\n\n:::encrypted{password="test-password"}\nPrivate words\n:::', 1]
  ] as const) {
    const { metadata } = await processor.render(source);
    assert.equal(metadata.frontmatter.sorapaperWords, expected, "Markdown: " + source);
    const frontmatter: Record<string, unknown> = {};
    await mdx.process(source, "post.mdx", frontmatter);
    assert.equal(frontmatter.sorapaperWords, expected, "MDX: " + source);
  }
});

test("tag-like text in raw HTML does not hide subsequent Markdown", async () => {
  const { metadata } = await processor.render([
    "Intro", "<!-- <svg> -->", '<script>const example = "<code>";</script>',
    '<div title="<pre>"></div>', "[Read this](/posts/) after"
  ].join("\n\n"));
  assert.equal(metadata.frontmatter.sorapaperWords, 4);
});

test("moment links keep their destinations without article backlink IDs", () => {
  const link: Element = { type: "element", tagName: "a", properties: { href: "/posts/post/" }, children: [] };
  const file = new VFile({ path: "/site/src/content/moments/day.md" });
  rehypePostLinks({ linkPreview: true })({ type: "root", children: [link] }, file);
  assert.deepEqual(link.properties, { href: "/posts/post/" });
});

test("encrypted headings, text and passwords stay out of HTML and Astro headings", async () => {
  const { code, metadata } = await processor.render(`## Public

:::encrypted{password="test-password"}
## Private heading

Private text
:::

:::encrypted{password="other-password"}
Second secret
:::

## Public`);

  assert.deepEqual(metadata.headings.map(({ slug }) => slug), ["public", "public-1"]);
  assert.doesNotMatch(code, /Private|Second secret|test-password|other-password|data-encrypted-source/);
  assert.equal(code.match(/data-encrypted-payload=/g)?.length, 2);
});

test("Astro MDX camelCase attributes preserve encryption and Wiki diagnostics before indexing", () => {
  const link = (slug: string): Element => ({
    type: "element", tagName: "a", properties: { href: "/posts/" + slug + "/", dataWikiLink: "true" }, children: []
  });
  const block: Element = {
    type: "element", tagName: "div", children: [link("private")],
    properties: {
      dataEncryptedSource: "true", dataEncryptedPassphrase: "example",
      dataEncryptedKey: "diary", dataEncryptedShared: "true"
    }
  };
  const tree: Root = { type: "root", children: [block, link("public")] };
  const file = new VFile({ data: { astro: { frontmatter: {} }, sorapaperEncryptedCount: 1 } });
  const base = "/posts";
  rehypeBasePaths({ base })?.(tree);
  rehypeEncrypted()(tree, file);
  rehypePostLinks({ base, linkPreview: true })(tree, file);
  assert.ok(block.properties["data-encrypted-payload"]);
  assert.equal(block.properties["data-encrypted-key"], "diary");
  assert.equal(block.properties["data-encrypted-shared"], "true");
  assert.doesNotMatch(JSON.stringify(tree), /dataEncryptedPassphrase|\/private\//);
  assert.deepEqual(file.data.astro?.frontmatter?.sorapaperPostLinks, [
    { href: "/posts/posts/public/", wiki: true, id: "sp:mention:1", preview: 1 }
  ]);
});

test("a lost encryption marker stops rendering", () => {
  const file = new VFile();
  const tree: MarkdownRoot = { type: "root", children: [{ type: "containerDirective", name: "encrypted", children: [] }] };
  remarkEncrypted()(tree, file);
  assert.throws(() => rehypeEncrypted()({ type: "root", children: [] }, file), /Cannot safely render/);
});

test("rejects nested blocks and content that Markdown would publish outside encryption", async (t) => {
  t.mock.method(console, "error", () => {});
  const encrypted = ':::encrypted{password="test-password"}\nSecret\n:::';
  await assert.rejects(
    processor.render(`:::::encrypted\n::::details\n${encrypted}\n::::\n:::::`),
    /Nested :::encrypted/
  );
  await assert.rejects(processor.render(`::::mermaid\n${encrypted}\n::::`), /outside :::mermaid/);
  for (const content of ["text[^x]\n\n[^x]: ## Secret heading", "[link]: /secret"]) {
    await assert.rejects(processor.render(`:::encrypted\n${content}\n:::`), /definitions cannot be encrypted/);
  }
});

test("prefixes Markdown images, gallery Live Photos and local music including fallbacks", async () => {
  const { code } = await processor.render(`![Photo](/covers/photo.jpg)

::::gallery
:::img{src="/photos/a.jpg" live="/photos/a.mov" href="/photos/"}
:::
::::

::music{provider="local" src="/media/song.mp3" title="Music" cover="/media/cover.jpg"}`);

  for (const attribute of [
    'src="/blog/covers/photo.jpg"',
    'href="/blog/photos/"',
    'data-live-src="/blog/photos/a.mov"',
    'data-live-photo-src="/blog/photos/a.jpg"',
    'data-video-src="/blog/photos/a.mov"',
    'data-photo-src="/blog/photos/a.jpg"',
    '<img src="/blog/photos/a.jpg"',
    'url="/blog/media/song.mp3"',
    'cover="/blog/media/cover.jpg"',
    'href="/blog/media/song.mp3"'
  ]) {
    assert.ok(code.includes(attribute), attribute);
  }
});

test("preserves external, relative and already prefixed URLs", async () => {
  const { code } = await processor.render(`[relative](../article/) [local](/blog/post/?page=2#top)

:::img{src="//cdn.example.com/a.jpg" live="https://cdn.example.com/a.mov" href="#anchor"}
:::`);
  assert.match(code, /href="\.\.\/article\/"/);
  assert.ok(code.includes('href="/blog/post/?page=2#top"'));
  assert.ok(code.includes('src="//cdn.example.com/a.jpg"'));
  assert.ok(code.includes('data-video-src="https://cdn.example.com/a.mov"'));
  assert.ok(code.includes('href="#anchor"'));
});
