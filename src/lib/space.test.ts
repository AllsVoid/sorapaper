import assert from "node:assert/strict";
import test from "node:test";
import { defaultThemeConfig } from "../config/theme.ts";
import { collectionsSchema, momentsSchema, photosSchema, projectsSchema } from "./content-schema.ts";
import { testPost } from "./test-post.ts";
import { readPhotoExif } from "./photo-exif.ts";
import { enabledPages, getAlbums, localText, spacePosts, writingStats } from "./space.ts";

test("older configurations have no space routes and downloads do not enable photos", () => {
  assert.deepEqual(enabledPages(defaultThemeConfig.space), []);
  assert.deepEqual(enabledPages({ ...defaultThemeConfig.space, stats: true, photoDownloads: true }), ["stats"]);
});

test("personal entries accept bilingual values, validate local paths and keep zero ratings", () => {
  const date = "2026-12-23";
  const moment = momentsSchema.parse({ date });
  assert.equal(moment.date.toISOString(), date + "T00:00:00.000Z");
  assert.equal(moment.draft, false);
  assert.equal(moment.summary, undefined);
  assert.equal(momentsSchema.parse({ date, summary: "  A moment  " }).summary, "A moment");
  assert.throws(() => momentsSchema.parse({ date, summary: " " }));
  assert.throws(() => momentsSchema.parse({ date: "2026-02-30" }));
  assert.throws(() => momentsSchema.parse({ date, lang: "fr" }));
  const photo = { src: "/photo.jpg", alt: { zh: "天空", en: "Sky" }, date };
  assert.equal(localText(photosSchema.parse(photo).alt, "en"), "Sky");
  for (const invalid of [{ src: "//other.com" }, { live: "javascript:alert(1)" }, { album: "../.." }, { alt: "" }]) {
    assert.throws(() => photosSchema.parse({ ...photo, ...invalid }));
  }
  const project = { name: "SoraPaper", description: "Theme" };
  assert.equal(projectsSchema.parse({ ...project, demo: "/about/" }).status, "active");
  assert.throws(() => projectsSchema.parse({ ...project, repository: "/local" }));
  const book = { kind: "book", name: "Title" };
  assert.equal(collectionsSchema.parse({ ...book, rating: 0 }).rating, 0);
  assert.throws(() => collectionsSchema.parse({ ...book, rating: 6 }));
});

test("albums only use public titles, allow a slug fallback and reject ambiguity", () => {
  const data = { draft: false, album: "sky" };
  const albumTitle = { zh: "天空", en: "Sky" };
  const photos = [
    { data }, { data: { ...data, albumTitle } }, { data: { ...data, album: "sea" } },
    { data: { draft: true, album: "sky", albumTitle: "Hidden" } },
    { data: { draft: true, album: "secret" } }
  ];
  assert.deepEqual([...getAlbums(photos)], [["sky", albumTitle], ["sea", "sea"]]);
  assert.throws(() => getAlbums([...photos, { data: { ...data, albumTitle: "Other" } }]), /Conflicting/);
});

test("photo EXIF is opt-in, keeps camera details only and tolerates broken files", async () => {
  const photo = photosSchema.parse({ src: "/one.jpg", alt: "Photo", date: "2026-12-23" });
  assert.equal(photo.exif, false);
  // JPEG header with model ABC and artist XYZ.
  const header = Buffer.from(
    "ffd8ffe1002e45786966000049492a00080000000200" +
    "1001020004000000414243003b0102000400000058595a0000000000ffd9", "hex"
  );
  assert.deepEqual(await readPhotoExif(header), { camera: "ABC", lens: undefined, exposure: undefined });
  assert.equal(await readPhotoExif(Buffer.from("invalid")), undefined);
});

test("links use published translations, remove duplicates and respect custom slugs", () => {
  const zh = testPost("zh-post", { slug: "notes/hello", translationKey: "hello" });
  const en = testPost("en-post", { lang: "en", translationKey: "hello" });
  const draft = testPost("secret", { draft: true });
  const links = ["notes/hello", "en-post", "unknown", "secret"];
  assert.deepEqual(spacePosts(links, [zh, en, draft], "en"), [en]);
  assert.deepEqual(spacePosts(["notes/hello"], [zh], "en"), []);
  assert.deepEqual(spacePosts(["en-post"], [zh, en], "zh"), [zh]);
});

test("writing stats group by UTC, omit drafts and measure coverage per language", () => {
  const first = testPost("first", { translationKey: "a", pubDate: new Date("2026-01-01T01:00:00+08:00") });
  const second = testPost("second", { translationKey: "b" });
  const en = testPost("first-en", { lang: "en", translationKey: "a" });
  const draft = testPost("draft", { draft: true, lang: "en", translationKey: "b" });
  const hidden = testPost("hidden", { draft: true });
  const entries = [first, second, en, draft, hidden].map((post, words) => ({ post, words }));
  const stats = writingStats(entries, "zh");
  assert.equal(stats.words, 1);
  assert.equal(stats.longest?.post.id, second.id);
  assert.equal(stats.coverage, 50);
  assert.deepEqual(stats.years.map(({ year, months }) => [year, months.indexOf(1)]), [["2026", 0], ["2025", 11]]);
  assert.equal(writingStats(entries, "en").coverage, 100);
  assert.deepEqual(writingStats([], "zh"), { posts: [], years: [], words: 0, longest: undefined, coverage: 0 });
});
