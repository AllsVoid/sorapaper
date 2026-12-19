import assert from "node:assert/strict";
import test from "node:test";
import { toHtml } from "hast-util-to-html";
import { createShikiCodeBlockTransformer, rehypeCodeBlockFrames } from "./code-blocks.mjs";

test("copy preserves shell variables but omits the decorative prompt", () => {
  const source = "echo $HOME";
  const context = { source, options: { lang: "sh", meta: { prompt: "$", promptLines: "1" } } };
  const shiki = createShikiCodeBlockTransformer();
  const line = { type: "element", tagName: "span", children: [{ type: "text", value: source }] };
  shiki.line.call(context, line, 1);
  const pre = { type: "element", tagName: "pre", children: [{ type: "element", tagName: "code", children: [line] }] };
  shiki.pre.call(context, pre);
  const tree = { type: "root", children: [pre] };
  rehypeCodeBlockFrames()(tree);
  const html = toHtml(tree);
  assert.match(html, /code-line-prompt/);
  assert.ok(html.includes(`data-code="${source}"`));
});
