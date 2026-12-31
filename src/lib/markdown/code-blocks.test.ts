import assert from "node:assert/strict";
import test from "node:test";
import { toHtml } from "hast-util-to-html";
import { codeToHast } from "shiki";
import { codeThemes } from "../../../astro.config.ts";
import { createShikiCodeBlockTransformer, rehypeCodeBlockFrames } from "./code-blocks.ts";

test("copy preserves shell variables but omits the decorative prompt", async () => {
  const source = "echo $HOME";
  const tree = await codeToHast(source, {
    lang: "sh",
    theme: "github-light",
    meta: { prompt: "$", promptLines: "1" },
    transformers: [createShikiCodeBlockTransformer()]
  });
  rehypeCodeBlockFrames()(tree);
  const html = toHtml(tree);
  assert.match(html, /code-line-prompt/);
  assert.ok(html.includes(`data-code="${source}"`));
});

test("light code colors deepen keywords and additions without changing dark tokens or source text", async () => {
  const options = {
    themes: codeThemes,
    defaultColor: false as const,
    transformers: [createShikiCodeBlockTransformer()]
  };
  const js = toHtml(await codeToHast("const color = '#d73a49';", { ...options, lang: "js", meta: { mark: "1" } }));
  assert.match(js, /is-highlighted/);
  assert.match(js, /--shiki-light:#bd293e;--shiki-dark:#f97583">const</i);
  assert.ok(js.includes("'#d73a49'"));

  const diff = toHtml(await codeToHast("-old\n+new", { ...options, lang: "diff" }));
  assert.match(diff, /--shiki-light:#b31d28;--shiki-dark:#fdaeb7">-old</i);
  assert.match(diff, /--shiki-light:#1a7330;--shiki-dark:#85e89d">\+new</i);
});

test("a custom source label and mixed-case filename survive with copy disabled", async () => {
  const tree = await codeToHast("echo hello", {
    lang: "sh",
    theme: "github-light",
    meta: { title: "Install.sh", url: "https://example.org", linkText: "Original script" },
    transformers: [createShikiCodeBlockTransformer()]
  });
  rehypeCodeBlockFrames({ copyButton: false })(tree);
  const html = toHtml(tree);
  assert.match(html, />Install\.sh<\/span>/);
  assert.match(html, /href="https:\/\/example\.org" target="_blank" rel="noreferrer">Original script<\/a>/);
  assert.match(html, /data-code-expand/);
  assert.match(html, /stroke-width="1\.75"/);
  assert.doesNotMatch(html, /data-code-copy/);
});

test("code frames normalize Shiki classes and ignore non-string source URLs", async () => {
  const tree = await codeToHast("echo hello", {
    lang: "sh",
    theme: "github-light",
    transformers: [
      {
        pre(node) {
          delete node.properties.className;
          node.properties.class = ["shiki", 42, "sorapaper-code-pre"];
          node.properties["data-code-url"] = ["https://example.org"];
        }
      },
      createShikiCodeBlockTransformer()
    ]
  });
  const pre = tree.children[0];
  assert.ok(pre.type === "element");
  assert.deepEqual(pre.properties.className, ["shiki", "42", "sorapaper-code-pre", "has-line-numbers"]);
  assert.equal(pre.properties.class, undefined);
  rehypeCodeBlockFrames()(tree);
  const html = toHtml(tree);
  assert.match(html, /class="code-window"/);
  assert.doesNotMatch(html, /code-window-link/);
});
