import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import config from "../sorapaper.ts";
import { defaultThemeConfig } from "../src/config/theme.ts";
import { blogSchema, collectionsSchema, friendsSchema, momentsSchema, photosSchema, projectsSchema } from "../src/lib/content-schema.ts";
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

test("new moment saves the supplied Markdown as a dated draft", t => {
  const root = fixture(t);
  const text = "今天**终于**把博客折腾好了。";
  const file = createDraft(["moment", text], root);
  assert.ok(file.startsWith(join(root, "src/content/moments/")));
  const { frontmatter, content } = parseFrontmatter(readFileSync(file, "utf8"));
  const data = momentsSchema.parse(frontmatter);
  assert.equal(data.lang, config.site?.defaultLocale ?? "zh");
  assert.equal(data.draft, true);
  assert.ok(data.date instanceof Date);
  assert.equal(content.trim(), text);
  assert.equal(data.summary, undefined);
  const en = createDraft(["moment", "Day one", "--lang", "en"], root);
  assert.match(readFileSync(en, "utf8"), /lang: en/);
  assert.throws(() => createDraft(["moment", " "], root), /Usage/);
  assert.throws(() => createDraft(["moment", text, "--slug", "../oops"], root), /Usage/);
});

test("new supports MDX, translation keys, series and moment metadata", t => {
  const root = fixture(t);
  const file = createDraft([
    "post", "Rain", "--mdx", "--lang", "en", "--slug", "rain/en", "--translation-key", "rain",
    "--series", "Weather", "--series-order", "2", "--series-total", "3", "--tags", "Rain, Sky",
    "--category", "Notes", "--cover", "/sky.jpg", "--cover-alt", "Clouds", "--no-comments", "--no-toc", "--pinned"
  ], root);
  assert.equal(file, join(root, "src/content/blog/rain/en.mdx"));
  const post = blogSchema.parse(parseFrontmatter(readFileSync(file, "utf8")).frontmatter);
  assert.equal(post.translationKey, "rain");
  assert.equal(post.seriesOrder, 2);
  assert.equal(post.seriesTotal, 3);
  assert.deepEqual(post.tags, ["Rain", "Sky"]);
  assert.deepEqual(post.cover, { src: "/sky.jpg", alt: "Clouds" });
  assert.ok(post.draft && post.pinned && !post.toc && !post.comments);
  assert.throws(() => createDraft(["post", "Rain", "--slug", "rain/en"], root), /Duplicate post slug/);
  const moment = createDraft(["moment", "Hello", "--summary", "Hi", "--mood", "Fine", "--date", "2026-03-03"], root);
  const data = momentsSchema.parse(parseFrontmatter(readFileSync(moment, "utf8")).frontmatter);
  assert.equal(data.summary, "Hi");
  assert.equal(data.mood, "Fine");
  assert.equal(data.date.toISOString().slice(0, 10), "2026-03-03");
});

test("new creates valid personal entries and public friend links without overwriting files", t => {
  const root = fixture(t);
  function entry(path: string, ...args: string[]) {
    const file = createDraft(args, root);
    assert.equal(file, join(root, "src/content", path));
    return parseFrontmatter(readFileSync(file, "utf8")).frontmatter;
  }
  const photo = photosSchema.parse(entry("photos/sky.md", "photo", "Sky", "--src", "/sky.jpg",
    "--album", "spring", "--album-title", "Spring", "--live", "/sky.mov", "--exif"));
  assert.ok(photo.draft && photo.exif);
  assert.equal(photo.albumTitle, "Spring");
  assert.equal(photo.live, "/sky.mov");
  const description = 'Test: "one"\ndraft: false';
  const project = projectsSchema.parse(entry("projects/tool.md", "project", "Tool", "--description", description,
    "--status", "paused", "--tech", "TypeScript, Astro", "--order", "0", "--related", "rain/en"));
  assert.equal(project.description, description);
  assert.ok(project.draft);
  assert.deepEqual(project.tech, ["TypeScript", "Astro"]);
  assert.deepEqual(project.related, ["rain/en"]);
  for (const kind of ["book", "movie", "music"]) {
    const item = collectionsSchema.parse(entry("collections/" + kind + ".md", kind, kind, "--rating", "0"));
    assert.equal(item.kind, kind);
    assert.equal(item.rating, 0);
    assert.ok(item.draft);
  }
  const item = entry("collections/reading.md", "collection", "Reading", "--kind", "book", "--creator", "Editor");
  assert.equal(collectionsSchema.parse(item).creator, "Editor");
  const friend = entry("friends/site.md", "friend", "Site", "--href", "https://example.org", "--tags", "Astro");
  assert.equal(friendsSchema.parse(friend).href, "https://example.org");
  assert.ok(!("draft" in friend));
  assert.throws(() => createDraft(["photo", "Sky", "--src", "/other.jpg"], root), /EEXIST/);
});

test("new rejects invalid fields before writing and dry runs do not create directories", t => {
  const root = fixture(t);
  for (const args of [
    ["project", "Test"], ["project", "Test", "--description", "ok", "--slug", "../escape"],
    ["photo", "Test", "--src", "relative.jpg"], ["photo", "Test", "--src", "/x", "--album", "Bad"],
    ["friend", "Test", "--href", "javascript:alert(1)"], ["moment", "Text", "--mdx"],
    ["book", "Test", "--rating", "5.5"], ["movie", "Test", "--kind", "book"],
    ["collection", "Test", "--kind", "game"], ["post", "Test", "--cover-alt", "Sky"],
    ["post", "Test", "--series-order", "2"], ["post", "Test", "--unknown"]
  ]) assert.throws(() => createDraft(args, root), args.join(" "));
  createDraft(["photo", "Sky", "--src", "/sky.jpg", "--dry-run"], root);
  for (const name of ["photos", "projects", "friends", "collections", "moments"]) {
    assert.ok(!existsSync(join(root, "src/content", name)));
  }
});

test("cli forwards new, doctor and upgrade arguments and preserves failure codes", t => {
  const root = fixture(t);
  const cli = (...args: string[]) => spawnSync(process.execPath,
    ["--experimental-strip-types", join(import.meta.dirname, "cli.ts"), ...args], { cwd: root, encoding: "utf8" });
  const preview = cli("new", "post", "Preview", "--mdx", "--dry-run");
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /preview\.mdx/);
  assert.ok(!existsSync(join(root, "src/content/blog/preview.mdx")));
  assert.match(cli("--", "new", "--help").stdout, /--album/);
  assert.match(cli("new", "--", "moment", "Just testing", "--dry-run").stdout, /Preview/);
  assert.ok(!existsSync(join(root, "src/content/moments")));
  assert.match(cli("upgrade", "--help").stdout, /--apply/);
  assert.equal(cli("unknown").status, 1);
  post(root, "bad.md", "", "[Missing](/missing/)");
  const report = cli("doctor", "--json");
  assert.equal(report.status, 1, report.stderr);
  const data = JSON.parse(report.stdout);
  assert.equal(data.count, 1);
  assert.match(data.errors.join("\n"), /missing local link/);
});

function post(root: string, filename: string, fields: string, body = "") {
  writeFileSync(join(root, "src/content/blog", filename),
    ["---", "title: Test", "description: Text", "pubDate: 2026-01-01", fields, "---", body].join("\n"));
}

test("doctor checks enabled space routes, album slugs, assets and published recommendations", async (t) => {
  const root = fixture(t);
  const space = { ...defaultThemeConfig.space, photos: true, moments: true, projects: true };
  function item(folder: string, id: string, fields: string, body = "") {
    const dir = join(root, "src/content", folder);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, id + ".md"), ["---", fields, "---", body].join("\n"));
  }
  const photo = "src: /missing.jpg\nlive: /missing.mov\nalt: Sky\ndate: 2026-01-01";
  item("photos", "sky", photo + "\nalbum: sky");
  item("photos", "private", photo + "\nalbum: private\ndraft: true");
  item("projects", "app", "name: App\ndescription: Demo\nrelated: [draft]\ndemo: /photos/sky/");
  item("moments", "day", "date: 2026-02-01", "[Valid](../projects/) [Missing](missing/) ![Image](/day.jpg)");
  post(root, "draft.md", "draft: true");
  post(root, "post.md", "", "[Sky](/photos/sky/) [Hidden](/photos/private/) [Stats](/stats/)");
  const { errors, warnings } = await diagnose(root, space);
  const report = errors.join("\n");
  assert.match(report, /missing\.jpg/);
  assert.match(report, /missing\.mov/);
  assert.match(report, /day\.jpg/);
  assert.match(report, /missing local link missing\//);
  assert.match(report, /photos\/private\//);
  assert.match(report, /missing local link \/stats\//);
  assert.doesNotMatch(report, /photos\/sky\/|missing local link \.\.\/projects/);
  assert.match(warnings.join("\n"), /app.md: missing published related post: draft/);
  const disabled = await diagnose(root, defaultThemeConfig.space);
  assert.match(disabled.errors.join("\n"), /missing local link \/photos\/sky\//);
  assert.doesNotMatch(disabled.errors.join("\n"), /missing\.jpg|day\.jpg/);
});

test("doctor validates public moment references once and warns for drafts", async (t) => {
  const root = fixture(t);
  post(root, "target.md", "", "## Heading");
  const dir = join(root, "src/content/moments");
  mkdirSync(dir, { recursive: true });
  const fields = "---\ndate: 2026-01-01\n";
  writeFileSync(join(dir, "public.md"), fields + [
    "references: [{ id: ok, title: Example, url: 'https://example.org' }]", "---",
    "[[target#heading]] [[target#missing]] [[absent]] :cite[ok] :cite[bad]", "",
    ':::encrypted{password="example"}', "[[private]]", ":::"
  ].join("\n"));
  writeFileSync(join(dir, "draft.md"), fields + "draft: true\n---\n[[pending]]");
  const { errors, warnings } = await diagnose(root, { ...defaultThemeConfig.space, moments: true });
  const report = errors.filter(error => error.includes("public.md"));
  assert.equal(report.length, 3, report.join("\n"));
  assert.match(report.join("\n"), /moments\/public.md: missing Wiki heading: target#missing/);
  assert.match(report.join("\n"), /missing published Wiki target: absent/);
  assert.match(report.join("\n"), /Unknown reference ID "bad"/);
  assert.match(warnings.join("\n"), /moments\/draft.md: missing published Wiki target: pending/);
  assert.doesNotMatch(errors.join("\n"), /pending|private/);
});

test("doctor handles Markdown and MDX slug and translation conflicts", async (t) => {
  const root = fixture(t);
  post(root, "Hello World.md", "translationKey: hello");
  post(root, "other.mdx", "slug: hello-world");
  assert.match((await diagnose(root)).errors.join("\n"), /Duplicate published post slug/);
  post(root, "other.mdx", "translationKey: hello");
  assert.match((await diagnose(root)).errors.join("\n"), /Duplicate published translationKey/);
});

test("new and doctor ignore hidden files and uppercase extensions like the collection loader", async (t) => {
  const root = fixture(t);
  for (const file of ["notes.MD", "page.MDX", ".hidden.md"]) post(root, file, "slug: rain");
  assert.ok(existsSync(createDraft(["post", "Rain"], root)));
  const { count, errors } = await diagnose(root);
  assert.equal(count, 1);
  assert.doesNotMatch(errors.join("\n"), /Duplicate post slug/);
});

test("new and doctor reject a draft that would hide a published custom slug", async (t) => {
  const root = fixture(t);
  post(root, "earlier.md", 'slug: " rain "');
  assert.throws(() => createDraft(["post", "Rain"], root), /Duplicate post slug "rain".*earlier\.md.*rain\.md/);
  assert.equal(existsSync(join(root, "src/content/blog/rain.md")), false);
  post(root, "rain.md", "draft: true");
  const { errors } = await diagnose(root);
  const conflict = errors.find(message => message.includes('Duplicate post slug "rain"'));
  assert.ok(conflict?.includes("earlier.md") && conflict.includes("rain.md"));
});

test("drafts reserve inferred nested index slugs without occupying public series or translations", async (t) => {
  const root = fixture(t);
  mkdirSync(join(root, "src/content/blog/Notes/First Day"), { recursive: true });
  const fields = "translationKey: intro\nseries: Guide\nseriesTotal: 1";
  post(root, "intro.md", fields);
  post(root, ".ignored.md", "slug: intro");
  post(root, "Notes/First Day/index.mdx", fields + "\ndraft: true");
  assert.throws(() => createDraft(["post", "Note", "--slug", "notes/first-day"], root),
    /Duplicate post slug "notes\/first-day".*First Day\/index\.mdx.*notes\/first-day\.md/);
  post(root, "custom.md", "slug: notes/first-day/index");
  const { errors } = await diagnose(root);
  assert.doesNotMatch(errors.join("\n"), /Duplicate|seriesTotal/);
  post(root, "other.md", "slug: notes/first-day\ndraft: true");
  assert.match((await diagnose(root)).errors.join("\n"), /Duplicate post slug "notes\/first-day"/);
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

test("doctor warns on unfinished draft bodies but still rejects invalid frontmatter", async (t) => {
  const root = fixture(t);
  const missing = ':::encrypted{key="doctor-draft-missing"}\nUnpublished\n:::';
  post(root, "pending.mdx", "draft: true", missing);
  post(root, "broken.md", "draft: true", ':::encrypted\nText[^1]\n\n[^1]: Note\n:::');
  post(root, "invalid.md", "draft: true\nslug: ../bad");
  const moments = join(root, "src/content/moments");
  mkdirSync(moments);
  writeFileSync(join(moments, "moment.md"), "---\ndraft: true\ndate: 2026-01-01\n---\n" + missing);
  t.mock.method(console, "error", () => {});
  const { errors, warnings } = await diagnose(root, { ...defaultThemeConfig.space, moments: true });
  assert.match(errors.join("\n"), /invalid.md/);
  assert.doesNotMatch(errors.join("\n"), /pending.mdx|moment.md|broken.md/);
  assert.match(warnings.join("\n"), /pending.mdx: missing passphrase/);
  assert.match(warnings.join("\n"), /moment.md: missing passphrase/);
  assert.ok(warnings.some(message => /broken\.md:.*footnote and link definitions/is.test(message)));
});

test("doctor checks literal native MDX URLs without evaluating expressions or exposing private links", async (t) => {
  const root = fixture(t);
  writeFileSync(join(root, "src/content/blog/relative.svg"), "<svg/>");
  mkdirSync(join(root, "public/posts/links"), { recursive: true });
  writeFileSync(join(root, "public/posts/links/public.svg"), "<svg/>");
  post(root, "links.mdx", "", [
    '![Bundled](./relative.svg)', "", '<img src="./relative.svg" alt="Missing" />', "",
    '<img src="./public.svg" alt="Published" />', "",
    '<img src="/missing-mdx.jpg" alt="Demo" />', "",
    'Read <a href="/missing-page/">missing</a> or <a href="/archive/">archive</a>.', "",
    '<Photo src="/component.jpg" />', "", '<img src={getSource()} />', "",
    '<a {...props} href="/overridden/">link</a>', "",
    ':::encrypted{password="private"}', '<img src="/private.jpg" />', ':::'
  ].join("\n"));
  const { errors } = await diagnose(root);
  assert.deepEqual(errors.filter(error => error.startsWith("links.mdx:")), [
    "links.mdx: missing local asset ./relative.svg",
    "links.mdx: missing local asset /missing-mdx.jpg", "links.mdx: missing local link /missing-page/"
  ]);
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
