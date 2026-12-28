import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import remarkMdx from "remark-mdx";
import { markdownOptions as options } from "../../astro.config.ts";
import { indexPostLinks } from "./post-links.ts";
import { momentsSchema } from "./content-schema.ts";
import type { BlogPost } from "./post-data.ts";
import { testPost } from "./test-post.ts";
import rehypeBasePaths from "./markdown/rehype-base-paths.ts";
import rehypePostLinks from "./markdown/rehype-post-links.ts";

async function scenario({ base = "/", backlinks = true, linkPreview = false, mdx = false } = {}) {
  const processor = await createMarkdownProcessor({
    ...options,
    syntaxHighlight: false,
    remarkPlugins: mdx ? [remarkMdx, ...options.remarkPlugins] : options.remarkPlugins,
    rehypePlugins: options.rehypePlugins.map(plugin =>
      Array.isArray(plugin) && (plugin[0] === rehypeBasePaths || plugin[0] === rehypePostLinks)
        ? [plugin[0], { base, backlinks, linkPreview }] : plugin
    )
  });
  const documents: Parameters<typeof indexPostLinks>[0] = [];
  async function add(id: string, body: string, fields: Partial<BlogPost["data"]> = {}) {
    const post = testPost(id, fields);
    const { code, metadata } = await processor.render(body, { frontmatter: { ...post.data } });
    documents.push({ post, headings: metadata.headings, remarkPluginFrontmatter: metadata.frontmatter });
    return code;
  }
  return { add, index: () => indexPostLinks(documents, base) };
}

test("link index keeps the first mention per post, preserves anchors and separates explicit translations", async () => {
  for (const base of ["/", "/garden", "/posts", "/博客", "/site name", "/site%20name"]) {
    const { add, index } = await scenario({ base });
    const code = await add("source", "[[目录/目标#小节|标题]] [again](/posts/目录/目标/) [[source]] [other](../other/)");
    await add("target", "## 小节", { slug: "目录/目标", translationKey: "pair" });
    await add("translated", "## Section", { lang: "en", translationKey: "pair" });
    await add("other", "[source][s]\n\n[s]: /posts/source/");
    await add("draft", "[[source]]", { draft: true });
    const { links, errors } = index();
    assert.deepEqual(errors, []);
    assert.match(code, /id="sp:mention:1"/);
    assert.doesNotMatch(code, /data-post-link/);
    const source = links.get("source");
    const target = links.get("目录/目标");
    assert.ok(source && target);
    assert.equal(source.previews.size, 0);
    assert.deepEqual(source.outgoing.map(item => item.post.id), ["target", "other"]);
    assert.equal(decodeURIComponent(source.outgoing[0].hash), "#小节");
    assert.equal(decodeURIComponent(target.incoming[0].hash), "#sp:mention:1");
    assert.deepEqual(links.get("translated")?.incoming, []);
    assert.deepEqual(source.incoming.map(item => item.post.id), ["other"]);
    assert.ok(!links.has("draft"));
  }
});

test("moment references leave ordinary heading anchors intact and use the default locale", async () => {
  const processor = await createMarkdownProcessor({ ...options, syntaxHighlight: false });
  const { code } = await processor.render([
    "[Jump](#footnote-label) [More](#user-content-fn-example)", "",
    "## Footnote Label", "", "## User Content Fn Example", "", ":cite[example]"
  ].join("\n"), {
    fileURL: pathToFileURL("src/content/moments/anchors.md"),
    frontmatter: { references: [{ id: "example", title: "Test", url: "https://example.org" }] }
  });
  for (const id of ["footnote-label", "user-content-fn-example"]) {
    assert.ok(code.includes(`href="#${id}"`) && code.includes(`id="${id}"`), code);
  }
  assert.match(code, /id="sp:moment:[^"]+:references:title"[^>]*>参考资料</);
});

test("moments validate Wiki headings without sharing article IDs, backlinks or previews", async () => {
  const processor = await createMarkdownProcessor({ ...options, syntaxHighlight: false });
  const { code, metadata } = await processor.render("[[target#ok]] [[target#missing]] [plain](/posts/target/)", {
    fileURL: pathToFileURL("src/content/moments/target.md"), frontmatter: {}
  });
  assert.doesNotMatch(code, /sp:mention|data-post-link/);
  const post = { collection: "moments" as const, id: "target", data: momentsSchema.parse({ date: "2026-01-01" }) };
  const { errors, links } = indexPostLinks([
    { post: testPost("target"), headings: [{ slug: "ok" }], remarkPluginFrontmatter: {} },
    { post, headings: metadata.headings, remarkPluginFrontmatter: metadata.frontmatter }
  ]);
  assert.deepEqual(errors, ["moments/target: missing Wiki heading: target#missing"]);
  assert.equal(links.size, 1);
  assert.deepEqual(links.get("target"), { incoming: [], outgoing: [], previews: new Map() });
});

test("previews group repeated Markdown and Wiki links independently of backlinks", async () => {
  for (const backlinks of [false, true]) {
    for (const mdx of [false, true]) {
      const { add, index } = await scenario({ base: "/garden", backlinks, linkPreview: true, mdx });
      const code = await add(mdx ? "source.mdx" : "source.md", [
        "[[目录/目标#章节|别名]] [other](../other/) [again](/posts/目录/目标/?q=test)",
        "[[source]] [draft](/posts/draft/) [missing](../missing/)",
        mdx ? '{"[[missing]]"}' : ""
      ].join("\n\n"));
      await add("target", "## 章节", { slug: "目录/目标" });
      await add("other", "", { lang: "en" });
      await add("draft", "[[source]]", { draft: true });
      const { links, errors } = index();
      assert.deepEqual(errors, []);
      assert.match(code, /data-post-link="3"/);
      assert.equal(code.includes("sp:mention:"), backlinks);
      const source = links.get("source");
      assert.ok(source);
      assert.deepEqual(Array.from(source.previews, ([post, ids]) => [post.id, ids]), [
        ["target", [1, 3]], ["other", [2]]
      ]);
      assert.equal(source.outgoing.length, backlinks ? 2 : 0);
      assert.equal(links.get("目录/目标")?.incoming.length, backlinks ? 1 : 0);
    }
  }
});

test("code, offsite and private links never create public connections or diagnostics", async () => {
  const { add, index } = await scenario({ linkPreview: true });
  await add("source", [
    "`[[missing]]` [remote](https://example.org/posts/target/) [network](//example.org/posts/target/)",
    ':::encrypted{password="local-example"}\n[private](/posts/target/) [[hidden]]\n:::',
    "~~~md\n[example](/posts/target/)\n~~~"
  ].join("\n\n"));
  await add("target", "## Target");
  const { links, errors, warnings } = index();
  assert.deepEqual(links.get("target")?.incoming, []);
  assert.deepEqual(links.get("source")?.outgoing, []);
  assert.equal(links.get("source")?.previews.size, 0);
  assert.deepEqual([...errors, ...warnings], []);
});

test("validation covers repeated and missing headings, draft targets and disabled panels", async () => {
  const { add, index } = await scenario({ backlinks: false });
  const code = await add("source", "[[target#ok]] [[target#absent]] [[draft]] [[missing]] :cite[unknown]");
  await add("target", "## OK");
  await add("draft", "[[unfinished]]", { draft: true });
  const { links, errors, warnings } = index();
  assert.doesNotMatch(code, /sp:mention/);
  assert.match(code, /href="\/posts\/target\/#ok"/);
  assert.deepEqual(links.get("target")?.incoming, []);
  assert.equal(errors.length, 4);
  assert.match(errors.join("\n"), /source: missing Wiki heading: target#absent/);
  assert.match(errors.join("\n"), /missing published Wiki target: draft/);
  assert.match(errors.join("\n"), /missing published Wiki target: missing/);
  assert.match(errors.join("\n"), /Unknown reference ID/);
  assert.deepEqual(warnings, ["draft: missing published Wiki target: unfinished"]);
});
