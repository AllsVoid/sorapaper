import assert from "node:assert/strict";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import remarkDirective from "remark-directive";
import remarkEncrypted from "./remark-encrypted.mjs";
import remarkCallouts from "./remark-callouts.mjs";
import remarkMediaEmbeds from "./remark-media-embeds.mjs";
import remarkMermaid from "./remark-mermaid.mjs";
import rehypeBasePaths from "./rehype-base-paths.mjs";
import rehypeEncrypted from "./rehype-encrypted.mjs";

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  remarkPlugins: [remarkDirective, remarkEncrypted, remarkCallouts, remarkMediaEmbeds, remarkMermaid],
  rehypePlugins: [[rehypeBasePaths, { base: "/blog" }], rehypeEncrypted]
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
