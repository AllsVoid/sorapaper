import assert from "node:assert/strict";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import remarkDirective from "remark-directive";
import { blogSchema } from "../content-schema.ts";
import remarkCitations from "./remark-citations.ts";
import remarkEncrypted from "./remark-encrypted.ts";
import remarkMermaid from "./remark-mermaid.ts";
import rehypeEncrypted from "./rehype-encrypted.ts";

const labels = {
  en: { title: "References", back: "Return to {number}, occurrence {occurrence}" },
  zh: { title: "参考资料", back: "返回资料 {number} 的第 {occurrence} 处引用" }
};
const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  remarkPlugins: [remarkDirective, remarkEncrypted, remarkMermaid, [remarkCitations, { labels }]],
  rehypePlugins: [rehypeEncrypted]
});
const astro = { id: "astro", title: " Astro ", url: "https://astro.build/", author: "The team", year: 2026 };
const notes = { id: "札记_1", title: "札记", url: "http://example.com/notes" };
const references = [astro, notes, { id: "unused", title: "Unused", url: "https://example.com/unused" }];

test("the blog schema validates unique IDs, plain metadata and absolute HTTP(S) links", () => {
  const post = { title: "Test", description: "Test", pubDate: "2026-12-01" };
  assert.equal(blogSchema.parse(post).references, undefined);
  assert.equal(blogSchema.parse({ ...post, references }).references?.[0].title, "Astro");
  const duplicate = blogSchema.safeParse({ ...post, references: [astro, astro] });
  assert.equal(duplicate.success, false);
  assert.deepEqual(duplicate.error.issues[0].path, ["references", 1, "id"]);
  assert.match(duplicate.error.issues[0].message, /Duplicate reference ID "astro"/);
  for (const invalid of [
    { id: "not an ID" }, { id: "" }, { title: " " }, { author: "" }, { year: 1.5 },
    { url: "/local" }, { url: "//example.org" }, { url: "https:example.org" }, { url: "javascript:alert(1)" }
  ]) {
    assert.equal(blogSchema.safeParse({ ...post, references: [{ ...astro, ...invalid }] }).success, false);
  }
});

test("references follow first use, skip unused sources and link to each occurrence", async () => {
  const { code, metadata } = await processor.render("## 段落\n\n正文:cite[札记_1] :cite[astro]:cite[札记_1]", {
    frontmatter: { lang: "zh", references }
  });
  assert.equal(metadata.frontmatter.sorapaperCitationErrors, undefined);
  assert.deepEqual(metadata.headings.map(({ text }) => text), ["段落"]);
  assert.equal(code.match(/data-pagefind-ignore/g)?.length, 4);
  assert.equal(code.match(/href="#ref:1"/g)?.length, 2);
  assert.match(code, /id="cite:1:2" href="#ref:1"/);
  assert.match(code, /href="#cite:1:2".*aria-label="返回资料 1 的第 2 处引用"/);
  assert.match(code, /参考资料.*id="ref:1" tabindex="-1".*札记.*id="ref:2".*>Astro<\/a> · The team · 2026/);
  assert.equal(code.match(/<li /g)?.length, 2);
  assert.doesNotMatch(code, /unused/i);
});

test("the default locale and escaped source metadata also work for raw frontmatter", async () => {
  const source = { ...astro, title: 'A "quote" <b>title</b>', author: "<img src=x>" };
  const { code } = await processor.render(":cite[astro]", { frontmatter: { references: [source] } });
  assert.match(code, />References<\/div>/);
  assert.match(code, /aria-label="Return to 1, occurrence 1"/);
  assert.match(code, /&#x3C;b>title/);
  assert.doesNotMatch(code, /<img|<a href="javascript:/);
  const invalid = { ...astro, url: "javascript:alert(1)" };
  const result = await processor.render(":cite[astro]", { frontmatter: { references: [invalid] } });
  assert.match(result.metadata.frontmatter.sorapaperCitationErrors[0], /references.0.url/);
  assert.doesNotMatch(result.code, /javascript:/);
});

test("report all missing or malformed citations, with or without references", async () => {
  const { metadata } = await processor.render(":cite[missing] :cite[]\n\n:cite[*rich*] :cite[id]{x=y}");
  const errors = metadata.frontmatter.sorapaperCitationErrors;
  assert.equal(errors.length, 4);
  assert.match(errors[0], /Line 1: Unknown reference ID "missing"/);
  assert.match(errors[3], /Line 3: Expected a plain reference ID/);
});

test("code, diagrams, headings, links and footnotes do not generate references", async () => {
  const { code, metadata } = await processor.render([
    "## Title :cite[astro]",
    "`:cite[astro]` [link :cite[astro]](/) <a href=\"/\">:cite[astro]</a> <code>:cite[astro]</code> [^note]",
    "```\n:cite[astro]\n```",
    ":::mermaid\ngraph TD\nA[:cite[astro]]\n:::",
    "[^note]: :cite[astro]"
  ].join("\n\n"), { frontmatter: { references } });
  assert.equal(metadata.frontmatter.sorapaperCitationErrors, undefined);
  assert.equal(code.match(/:cite\[astro\]/g)?.length, 8);
  assert.match(code, /data-footnote-ref/);
  assert.doesNotMatch(code, /class="references"|#ref:/);
});

test("encrypted citations disclose no private ID or occurrence in output or diagnostics", async () => {
  const { code, metadata } = await processor.render(
    ':::encrypted{password="example"}\n:cite[astro] :cite[札记_1]\n:::\n\nPublic :cite[astro]',
    { frontmatter: { references } }
  );
  const errors = metadata.frontmatter.sorapaperCitationErrors;
  assert.equal(errors.length, 2);
  assert.match(errors[0], /:::encrypted/);
  assert.doesNotMatch(errors.join(" "), /astro|札记/);
  assert.match(code, /data-encrypted-payload/);
  assert.match(code, /href="#cite:1:1"/);
  assert.doesNotMatch(code, /札记|example.com\/notes|cite:1:2|ref:2/);
});
