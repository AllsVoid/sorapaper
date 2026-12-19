import assert from "node:assert/strict";
import test from "node:test";
import { getRelatedPosts } from "./related.ts";

function post(id, data = {}) {
  return { id, data: { lang: "zh", tags: [], category: "", pubDate: new Date("2026-01-01"), ...data } };
}

test("related posts rank series, tags and category, then break ties by date", () => {
  const origin = post("intro", { series: "Astro", tags: ["CSS"], category: "Web" });
  const candidates = [
    origin, post("unrelated"), post("old", { category: "Web" }),
    post("recent", { category: "web", pubDate: new Date("2026-06-01") }),
    post("tags", { tags: ["css"] }), post("part-2", { series: "Astro" })
  ];
  assert.deepEqual(getRelatedPosts(origin, candidates).map(p => p.id), ["part-2", "tags", "recent"]);
  assert.deepEqual(getRelatedPosts(origin, candidates.slice(0, 2)), []);
});

test("explicit slugs preserve order, skip duplicates and unavailable posts, and allow opt-out", () => {
  const origin = post("intro", { related: ["draft", "intro", "other", "missing", "a/b", "a/b", "last"] });
  const candidates = [
    origin, post("last"), post("custom", { slug: "a/b" }), post("draft", { draft: true }), post("other", { lang: "en" })
  ];
  assert.deepEqual(getRelatedPosts(origin, candidates).map(p => p.id), ["custom", "last"]);
  assert.deepEqual(getRelatedPosts(post("off", { related: [], tags: ["a"] }), [post("match", { tags: ["a"] })]), []);
});
