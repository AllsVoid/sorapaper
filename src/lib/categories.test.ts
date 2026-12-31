import assert from "node:assert/strict";
import test from "node:test";
import { getAllCategories, getLocalizedCategory } from "./categories.ts";
import { testPost } from "./test-post.ts";
import type { Locale } from "../i18n/config.ts";

function post(id: string, category: string, translationKey?: string, lang: Locale = "zh") {
  return testPost(id, { category, lang, translationKey });
}

test("categories skip blank names, group case variants, and preserve publication order", () => {
  const posts = [post("a", "  开发/工具 "), post("b", "Design"), post("c", " "), post("d", "design")];
  assert.deepEqual(getAllCategories(posts), [
    { name: "Design", slug: "design", posts: [posts[1], posts[3]] },
    { name: "开发/工具", slug: "开发-工具", posts: [posts[0]] }
  ]);
  assert.deepEqual(getAllCategories([]), []);
});

test("category slug conflicts across locales identify both posts", () => {
  assert.throws(() => getAllCategories([post("first", "C++"), post("second", "C#", "other", "en")]),
    /category slug "c".*"C\+\+".*"first".*"C#".*"second"/);
});

test("category localization prefers an exact slug, then a unique translated group", () => {
  const [source] = getAllCategories([post("a", "设计", "one"), post("b", "设计", "two")]);
  const translated = post("c", "Design", "one", "en");
  const same = post("d", "设计", "another", "en");
  const related = post("e", "Design", undefined, "en");
  assert.deepEqual(getLocalizedCategory(source, getAllCategories([translated, same]))?.posts, [same]);
  assert.deepEqual(getLocalizedCategory(source, getAllCategories([translated, related]))?.posts, [translated, related]);
  const ambiguous = getAllCategories([translated, post("f", "Technology", "two", "en")]);
  assert.equal(getLocalizedCategory(source, ambiguous), undefined);
  assert.equal(getLocalizedCategory(source, []), undefined);
  const [unlinked] = getAllCategories([post("g", "生活")]);
  assert.equal(getLocalizedCategory(unlinked, getAllCategories([related])), undefined);
});
