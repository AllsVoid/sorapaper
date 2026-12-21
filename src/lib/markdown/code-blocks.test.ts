import assert from "node:assert/strict";
import test from "node:test";
import { toHtml } from "hast-util-to-html";
import { codeToHast } from "shiki";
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
