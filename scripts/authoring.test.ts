import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import config from "../sorapaper.ts";
import { blogSchema } from "../src/lib/content-schema.ts";
import { createDraft } from "./new.ts";
import { diagnose } from "./doctor.ts";

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "sorapaper-authoring-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "src/content/blog"), { recursive: true });
  return root;
}

test("new creates a valid draft and refuses traversal, invalid languages and overwrites", (t) => {
  const root = fixture(t);
  const title = '中文: "quoted"';
  const args = ["post", title, "--lang", "en", "--slug", "notes/test"];
  const file = createDraft(args, root);
  const read = () => blogSchema.parse(parseFrontmatter(readFileSync(file, "utf8")).frontmatter);
  assert.equal(read().title, title);
  assert.equal(read().draft, true);
  assert.equal(read().lang, "en");
  assert.equal(read().slug, "notes/test");
  assert.throws(() => createDraft(["post", "Replacement", "--slug", "notes/test"], root), /EEXIST/);
  assert.equal(read().title, title);
  assert.throws(() => createDraft(["post", title, "--slug", "../escape"], root), /Invalid slug/);
  assert.throws(() => createDraft(["post", title, "--lang", "fr"], root), /Usage/);
  const generated = createDraft(["post", "First Post"], root);
  assert.equal(generated, join(root, "src/content/blog/first-post.md"));
  const { frontmatter } = parseFrontmatter(readFileSync(generated, "utf8"));
  assert.equal(frontmatter.lang, config.site?.defaultLocale ?? "zh");
});

function post(root: string, filename: string, fields: string, body = "") {
  writeFileSync(join(root, "src/content/blog", filename),
    ["---", "title: Test", "description: Text", "pubDate: 2026-01-01", fields, "---", body].join("\n"));
}

test("doctor handles Markdown and MDX slug and translation conflicts", async (t) => {
  const root = fixture(t);
  post(root, "Hello World.md", "translationKey: hello");
  post(root, "other.mdx", "slug: hello-world");
  assert.match((await diagnose(root)).errors.join("\n"), /Duplicate published post slug/);
  post(root, "other.mdx", "translationKey: hello");
  assert.match((await diagnose(root)).errors.join("\n"), /Duplicate published translationKey/);
});

test("doctor checks local content, recommendation language and encryption, skipping code examples", async (t) => {
  const root = fixture(t);
  post(root, "test.md", "lang: en\nrelated: [other]", [
    "![Missing](/missing.jpg) [broken](/no-such-link/) [ok](/posts/other/)",
    "",
    "    ![Example](/example.jpg)",
    "",
    ':::encrypted{password="never-log-this"}',
    "[Secret](/never-log-this/)",
    ":::"
  ].join("\n"));
  post(root, "other.md", "lang: zh");
  const { errors, warnings } = await diagnose(root);
  assert.match(errors.join("\n"), /missing\.jpg/);
  assert.match(errors.join("\n"), /no-such-link/);
  assert.doesNotMatch(errors.join("\n"), /example\.jpg|posts\/other/);
  assert.match(warnings.join("\n"), /related post in en: other/);
  assert.match(warnings.join("\n"), /inline encryption password/);
  assert.doesNotMatch([...warnings, ...errors].join("\n"), /never-log-this/);
});

test("doctor reports missing encryption keys without flagging examples", async (t) => {
  const root = fixture(t);
  post(root, "locked.md", "lang: en", ':::encrypted{key="doctor-test-missing"}\nSecret\n:::');
  const { errors } = await diagnose(root);
  assert.match(errors.join("\n"), /locked.md: missing passphrase/);
});

test("doctor validates Markdown and MDX mentions and citations without running expressions", async (t) => {
  const root = fixture(t);
  post(root, "target.md", "slug: notes/topic", "## A section");
  post(root, "source.mdx", "lang: en", [
    'export const sample = "[[example]]"',
    '{"[[expression]]"}',
    "[[notes/topic#a-section|Read]] [[notes/topic#missing]] [[draft]] :cite[unknown]"
  ].join("\n\n"));
  post(root, "draft.md", "draft: true", "[[work-in-progress]]");
  const { errors, warnings } = await diagnose(root);
  assert.equal(errors.filter(message => message.startsWith("source.mdx:")).length, 3, errors.join("\n"));
  assert.match(errors.join("\n"), /source.mdx: missing Wiki heading: notes\/topic#missing/);
  assert.match(errors.join("\n"), /source.mdx: missing published Wiki target: draft/);
  assert.match(errors.join("\n"), /source.mdx: .*Unknown reference ID/);
  assert.match(warnings.join("\n"), /draft.md: missing published Wiki target: work-in-progress/);
});
