import assert from "node:assert/strict";
import test from "node:test";
import { blogSchema } from "./content-schema.ts";
import { testPost } from "./test-post.ts";
import {
  type BlogPost,
  assertUniquePostRoutes,
  formatPostDate,
  getAllSeries,
  getAllTags,
  getArchiveGroups,
  getHomePageCount,
  getHomePagination,
  getHomePostItems,
  getRecentUpdates,
  getTimelineMonthGroups
} from "./post-data.ts";

function post(id: string, data: Partial<BlogPost["data"]> = {}) {
  return testPost(id, { lang: "en", ...data });
}

test("series totals apply within one language and cannot contradict the published count", () => {
  assert.throws(() => post("missing", { seriesTotal: 1 }), /series name/);
  const first = post("one", { series: "Guide", seriesTotal: 1 });
  const other = post("two", { series: "Guide", seriesTotal: 2 });
  const zh = post("zh", { lang: "zh", series: "Guide", seriesTotal: 2 });
  assert.doesNotThrow(() => assertUniquePostRoutes([first, zh]));
  assert.throws(() => assertUniquePostRoutes([first, other]), /seriesTotal/);
  assert.throws(() => assertUniquePostRoutes([post("start", { series: "Guide" }), first]), /seriesTotal/);
});

test("home lists pinned articles once, keeps date order within each group and limits the list to six", () => {
  const posts = Array.from({ length: 8 }, (_, i) => post(String(i), { pinned: i === 2 || i === 7 }));
  const items = getHomePostItems(posts);
  assert.deepEqual(items.map(({ entry }) => entry.id), ["2", "7", "0", "1", "3", "4"]);
  assert.deepEqual(items.map(({ featured }) => featured), [true, true, false, false, false, false]);
});

test("home features only the latest article when no articles are pinned", () => {
  assert.deepEqual(getHomePostItems([]), []);
  const items = getHomePostItems([post("latest"), post("older")]);
  assert.deepEqual(items.map(({ featured }) => featured), [true, false]);
});

test("pagination keeps every post once and only promotes pins on the first page", () => {
  const posts = Array.from({ length: 13 }, (_, i) => post(String(i), { pinned: i % 2 === 0 }));
  const items = [1, 2, 3].map((page) => getHomePostItems(posts, page));
  assert.deepEqual(items.map((page) => page.length), [6, 6, 1]);
  assert.deepEqual(items.flat().map(({ entry }) => entry.id),
    ["0", "2", "4", "6", "8", "10", "1", "3", "5", "7", "9", "11", "12"]);
  assert.ok(items[0].every(({ featured }) => featured));
  assert.ok(items.slice(1).flat().every(({ featured }) => !featured));
});

test("pagination links use the root for page one and recover to the last available locale page", () => {
  assert.deepEqual([0, 6, 7, 12, 13].map((count) => getHomePageCount(count)), [1, 1, 2, 2, 3]);
  assert.equal(getHomePagination(6, 1).next, undefined);
  assert.equal(getHomePagination(7, 1).next, "/page/2/");
  assert.deepEqual(getHomePagination(13, 2), {
    page: 2, total: 3, previous: "/", next: "/page/3/", fallback: undefined
  });
  assert.equal(getHomePagination(13, 3).previous, "/page/2/");
  assert.deepEqual(getHomePagination(7, 3), {
    page: 2, total: 2, previous: "/", next: undefined, fallback: "/page/2/"
  });
  assert.equal(getHomePagination(0, 3).fallback, "/");
  assert.equal(getHomePagination(6, 2).fallback, "/");
});

test("custom page sizes keep pins unique and locale fallback in sync with routes", () => {
  const posts = Array.from({ length: 9 }, (_, i) => post(String(i), { pinned: i % 2 === 1 }));
  for (const size of [1, 2, 4, 9, 12]) {
    const total = getHomePageCount(posts.length, size);
    const pages = Array.from({ length: total }, (_, i) => getHomePostItems(posts, i + 1, size));
    assert.equal(pages[0].length, Math.min(posts.length, size));
    assert.equal(pages[0][0].entry.id, "1");
    assert.deepEqual(pages.flat().map((item) => item.entry.id).sort(), posts.map((entry) => entry.id));
    assert.equal(getHomePagination(posts.length, total + 1, size).fallback, total === 1 ? "/" : "/page/" + total + "/");
  }
});

test("recent updates ignore unchanged posts, sort by update date and keep the latest three", () => {
  const unchanged = [post("missing"), post("same", { updatedDate: new Date("2026-01-01") }),
    post("earlier", { updatedDate: new Date("2025-12-31") })];
  assert.deepEqual(getRecentUpdates(unchanged), []);
  const updated = [3, 5, 2, 4].map((day) => post(String(day), { updatedDate: new Date(`2026-01-0${day}`) }));
  assert.deepEqual(getRecentUpdates([...unchanged, ...updated]).map(({ post }) => post.id), ["5", "4", "3"]);
});

test("revisions drive recent updates, retain same-day order and respect a later manual update", () => {
  const base = { title: "Notes", description: "Test", pubDate: "2026-01-01" };
  const revisions = [
    { date: "2026-01-02", summary: "First" },
    { date: "2026-01-04", summary: " Second " },
    { date: new Date("2026-01-04"), summary: "Third" }
  ];
  const data = blogSchema.parse({ ...base, revisions });
  assert.ok(data.revisions);
  assert.deepEqual(data.revisions.map(item => item.summary), ["Second", "Third", "First"]);
  assert.deepEqual(getRecentUpdates([{ id: "notes", collection: "blog", data }])[0].updatedDate, new Date("2026-01-04"));
  for (const day of [3, 5]) {
    const parsed = blogSchema.parse({ ...base, revisions, updatedDate: "2026-01-0" + day });
    assert.deepEqual(parsed.updatedDate, new Date("2026-01-0" + Math.max(4, day)));
  }
  assert.equal(blogSchema.parse(base).revisions, undefined);
  assert.equal(blogSchema.parse({ ...base, revisions: [] }).updatedDate, undefined);
});

test("revision entries require a valid date on or after publication and a nonempty summary", () => {
  const base = { title: "Notes", description: "Test", pubDate: "2026-01-01T12:00:00Z" };
  const item = { date: "2026-01-01", summary: "Edit" };
  assert.equal(blogSchema.parse({ ...base, revisions: [item] }).updatedDate, undefined);
  for (const invalid of [{ date: "2025-12-31" }, { date: "2026-02-30" }, { date: null }, { summary: " " }]) {
    const result = blogSchema.safeParse({ ...base, revisions: [{ ...item, ...invalid }] });
    assert.ok(!result.success);
    assert.deepEqual(result.error.issues[0].path, ["revisions", 0, Object.keys(invalid)[0]]);
  }
});

test("post slugs are globally unique and translation keys are unique within a language", () => {
  const first = post("one.md", { translationKey: "intro" });
  const translated = post("two", { lang: "zh", translationKey: "intro" });
  assert.doesNotThrow(() => assertUniquePostRoutes([first, translated, post("a"), post("b")]));
  assert.throws(() => assertUniquePostRoutes([first, post("two", { lang: "zh", slug: "one" })]),
    /post slug "one".*one.md.*two/);
  assert.throws(() => assertUniquePostRoutes([first, post("two", { translationKey: "intro" })]),
    /translationKey "intro".*"en".*one.md.*two/);
});

test("different names cannot silently share a tag or series route", () => {
  assert.throws(() => assertUniquePostRoutes([post("a", { tags: ["C++"] }), post("b", { lang: "zh", tags: ["C#"] })]),
    /tag slug "c".*"C\+\+".*"a".*"C#".*"b"/);
  assert.throws(() => assertUniquePostRoutes([post("a", { series: "Astro Basics" }), post("b", { series: "Astro-Basics" })]),
    /series slug "astro-basics".*"Astro Basics".*"a".*"Astro-Basics".*"b"/);
  assert.throws(() => assertUniquePostRoutes([post("a", { tags: [" "] })]), /Empty tag in "a"/);
});

test("case variants share routes and each article contributes once per tag", () => {
  const posts = [
    post("a", { tags: [" Astro ", "ASTRO"], series: " Astro Basics ", seriesOrder: 2 }),
    post("b", { lang: "zh", tags: ["astro"], series: "astro basics", seriesOrder: 1 })
  ];
  assert.doesNotThrow(() => assertUniquePostRoutes(posts));
  assert.deepEqual(getAllTags(posts), [{ name: "Astro", slug: "astro", count: 2 }]);
  assert.deepEqual(getAllSeries(posts), [{ name: "Astro Basics", slug: "astro-basics", posts: [posts[1], posts[0]] }]);
});

test("the archive keeps standalone posts in the timeline and orders series across years", () => {
  const last = post("last", { series: "Guide", seriesOrder: 2 });
  const note = post("note", { pubDate: new Date("2025-06-01") });
  const first = post("first", { series: "Guide", seriesOrder: 1, pubDate: new Date("2025-01-01") });
  const posts = [last, note, first];
  assert.deepEqual(getAllSeries(posts)[0].posts, [first, last]);
  assert.deepEqual(getArchiveGroups(posts), [["2026", [last]], ["2025", [note, first]]]);
  assert.deepEqual(getAllSeries([note]), []);
});

test("date labels and archive groups use UTC around New Year", () => {
  const january = post("jan");
  const december = post("dec", { pubDate: new Date("2025-12-31T23:59:59Z") });
  const posts = [january, december];
  assert.deepEqual(getArchiveGroups(posts), [["2026", [january]], ["2025", [december]]]);
  assert.deepEqual(getTimelineMonthGroups(posts).map(({ key }) => key), ["2026-0", "2025-11"]);
  assert.equal(formatPostDate(january.data.pubDate, "en", "day"), "Jan 1, 2026");
  assert.equal(formatPostDate(december.data.pubDate, "zh", "day"), "2025年12月31日");
  assert.equal(formatPostDate(january.data.pubDate, "zh", "month"), "1月");
  assert.equal(formatPostDate(december.data.pubDate, "en", "month"), "Dec");
});
