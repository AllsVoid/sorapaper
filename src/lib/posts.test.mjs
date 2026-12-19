import assert from "node:assert/strict";
import test from "node:test";
import {
  assertUniquePostRoutes,
  formatPostDate,
  getAllSeries,
  getAllTags,
  getArchiveGroups,
  getHomePostItems,
  getTimelineMonthGroups
} from "./post-data.ts";

function post(id, data = {}) {
  return { id, data: { lang: "en", tags: [], pinned: false, pubDate: new Date("2026-01-01"), ...data } };
}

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
