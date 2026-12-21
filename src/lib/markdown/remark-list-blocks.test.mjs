import assert from "node:assert/strict";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import remarkDirective from "remark-directive";
import remarkMdx from "remark-mdx";
import remarkCallouts from "./remark-callouts.mjs";
import remarkEncrypted from "./remark-encrypted.mjs";
import rehypeBasePaths from "./rehype-base-paths.mjs";
import rehypeEncrypted from "./rehype-encrypted.mjs";

for (const format of ["Markdown", "MDX"]) {
  const processor = await createMarkdownProcessor({
    syntaxHighlight: false,
    remarkPlugins: [...(format === "MDX" ? [remarkMdx] : []), remarkDirective, remarkEncrypted, remarkCallouts],
    rehypePlugins: [[rehypeBasePaths, { base: "/blog" }], rehypeEncrypted]
  });

  test(`${format} steps keep ordered list numbering and nested Markdown`, async () => {
    const { code, metadata } = await processor.render(`::::steps[**安装**]
5. Run \`pnpm install\`
   1. Check the output

6. Preview

   :::filetree
   - src
     - [index.astro](/about/)
   - **public/**
   - \`assets/\`
   - README.md
   :::
::::`);
    assert.match(code, /<figure class="steps-block"><figcaption><strong>安装<\/strong><\/figcaption>/);
    assert.deepEqual(metadata.headings, []);
    assert.match(code, /<ol start="5" class="steps-list" role="list">/);
    assert.match(code, /<code>pnpm install<\/code>/);
    assert.match(code, /<ol>\s*<li>Check the output<\/li>/);
    assert.match(code, /<div class="filetree-block"><ul class="filetree-list" role="list">/);
    assert.match(code, /data-filetree-kind="directory">src\s*<ul class="filetree-list"/);
    assert.match(code, /data-filetree-kind="file"><a href="\/blog\/about\/">index.astro<\/a>/);
    assert.match(code, /data-filetree-kind="directory"><strong>public\/<\/strong>/);
    assert.match(code, /data-filetree-kind="directory"><code>assets\/<\/code>/);
    assert.match(code, /data-filetree-kind="file">README.md/);
  });

  test(`${format} keeps captions and lists inside encrypted blocks private`, async () => {
    const { code } = await processor.render(`::::encrypted{password="test-password"}
:::steps
1. Private step
:::

:::filetree[Private caption]
- Private file
:::
::::`);
    assert.match(code, /data-encrypted-payload=/);
    assert.doesNotMatch(code, /Private|test-password|steps-block|filetree-block|data-filetree-kind/);
  });

  test(`${format} retains ordinary lists and mismatched directive content`, async () => {
    const { code } = await processor.render(`- ordinary/

:::steps
- unordered
:::

:::filetree
1. ordered
:::`);
    assert.match(code, /<li>ordinary\/<\/li>/);
    assert.match(code, /<li>unordered<\/li>/);
    assert.match(code, /<li>ordered<\/li>/);
    assert.doesNotMatch(code, /steps-|filetree-/);
  });
}
