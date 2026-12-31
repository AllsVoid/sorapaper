import assert from "node:assert/strict";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import type { Root, RootContent } from "mdast";
import remarkDirective from "remark-directive";
import remarkMath from "remark-math";
import remarkCallouts from "./remark-callouts.ts";
import remarkEncrypted from "./remark-encrypted.ts";
import remarkMermaid from "./remark-mermaid.ts";
import remarkWikiLinks from "./remark-wiki-links.ts";
import rehypeBasePaths from "./rehype-base-paths.ts";

function createProcessor(base: string) {
  return createMarkdownProcessor({
    syntaxHighlight: false,
    remarkPlugins: [remarkMath, remarkDirective, remarkEncrypted, remarkCallouts, remarkMermaid, remarkWikiLinks],
    rehypePlugins: [[rehypeBasePaths, { base }]]
  });
}

const processor = await createProcessor("/");

test("renders adjacent wiki links, aliases, nested slugs and fragments as ordinary anchors", async () => {
  const { code } = await processor.render(`See [[one]][[two-2|Custom & text]].

:::note
**[[目录/slug_name#章节-id|标签]]** and [[path/slug#part]]
:::`);
  assert.ok(code.includes('See <a href="/posts/one/" data-wiki-link="true">one</a><a href="/posts/two-2/" data-wiki-link="true">Custom &#x26; text</a>.'));
  assert.ok(decodeURIComponent(code).includes('<strong><a href="/posts/目录/slug_name/#章节-id" data-wiki-link="true">标签</a></strong>'));
  assert.ok(code.includes('<a href="/posts/path/slug/#part" data-wiki-link="true">path/slug</a>'));
});

test("distinguishes escaped brackets after Markdown decoding, even next to valid targets", async () => {
  const { code } = await processor.render(String.raw`> \[[same]] [\[same]] [[same\]] [[same]\]] &amp; [[same]]
> \\[[other]]`);
  assert.equal(code.match(/data-wiki-link/g)?.length, 2);
  assert.equal(code.match(/\[\[same\]\]/g)?.length, 4);
  assert.ok(code.includes('href="/posts/same/"'));
  assert.ok(code.includes('href="/posts/other/"'));
});

test("leaves invalid targets and unsupported syntax alone", async () => {
  const { code } = await processor.render(`[[../post]] [[/post]] [[post/]] [[a//b]] [[bad slug]] [[a__b]]
[[https://example.org]] [[post?param]] [[post#]] [[post#x#y]] [[#section]]
[[post|]] [[post|  ]] [[post|a|b]] [[[post]]] ![[embed]] [[post|line
break]]`);
  assert.doesNotMatch(code, /data-wiki-link/);
});

test("respects Markdown links, code, math, inline HTML, Mermaid and encrypted directives", async () => {
  const { code } = await processor.render(`[see [[inside]]](/url) [ref [[inside]]][id] ![[[alt]]](/photo)

[id]: /target

\`[[inline]]\` $[[formula]]$ <a href="/html">**[[link]]**</a> <code>[[raw]]</code> [[public]]

~~~md
[[code]]
~~~

:::mermaid
A[[diagram]]
:::

:::encrypted
[[secret]]
:::`);
  assert.equal(code.match(/data-wiki-link/g)?.length, 1);
  assert.ok(code.includes('href="/posts/public/"'));
  assert.ok(code.includes("[[secret]]"));
});

test("skips MDX expressions and JSX trees without suppressing surrounding Markdown", () => {
  const jsx = {
    type: "mdxJsxTextElement", name: "a", attributes: [],
    children: [{ type: "text", value: "[[inside]]" }]
  } satisfies RootContent;
  const expression = { type: "mdxTextExpression", value: '"[[expression]]"' } satisfies RootContent;
  const tree: Root = { type: "root", children: [jsx, expression, { type: "text", value: "[[outside]]" }] };
  remarkWikiLinks()(tree);
  assert.equal(jsx.children[0].value, "[[inside]]");
  assert.equal(expression.value, '"[[expression]]"');
  assert.equal(tree.children[2].type, "link");
  assert.equal(tree.children[2].url, "/posts/outside/");
});

test("prefixes site routes once when the deployment base overlaps a post path", async () => {
  for (const base of ["/blog", "/posts"]) {
    const nested = await createProcessor(base);
    const { code } = await nested.render(
      `[[slug]] [[posts/slug#part]] [plain](/posts/slug/) [prefixed](${base}/posts/slug/)
[home](${base}/#top) [download](${base}/notes.pdf) ![](${base}/photo.png)`
    );
    assert.equal(code.split(`href="${base}/posts/slug/"`).length - 1, 3);
    assert.ok(code.includes(`href="${base}/posts/posts/slug/#part"`));
    assert.ok(code.includes(`href="${base}/#top"`));
    assert.ok(code.includes(`href="${base}/notes.pdf"`));
    assert.ok(code.includes(`src="${base}/photo.png"`));
  }
});

test("disambiguates site routes and public files sharing the deployment prefix", async () => {
  for (const [base, path] of [
    ["/tags", "/tags/design/?view=all#top"], ["/archive", "/archive/#series"],
    ["/categories", "/categories/notes/"], ["/photos", "/photos/motion/"]
  ]) {
    const nested = await createProcessor(base);
    const { code } = await nested.render(`[plain](${path}) [prefixed](${base}${path}) [other](${base}/about/)`);
    assert.equal(code.split(`href="${base}${path}"`).length - 1, 2, code);
    assert.ok(code.includes(`href="${base}/about/"`));
  }
  const nested = await createProcessor("/photos");
  const { code } = await nested.render("![live](/photos/livephoto-test.jpg?v=1) ![sky](/photos/covers/sky.svg)");
  assert.match(code, /src="\/photos\/photos\/livephoto-test.jpg\?v=1"/);
  assert.match(code, /src="\/photos\/covers\/sky.svg"/);
});
