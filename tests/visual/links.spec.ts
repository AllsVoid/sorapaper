import { readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { expect, test } from "@playwright/test";

test("the built demo has no broken local links or missing fragments", async ({ page }) => {
  const dist = resolve(import.meta.dirname, "../../dist");
  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => "/" + relative(dist, join(entry.parentPath, entry.name)).split(sep).join("/"));
  const pages = files.filter(file => file.endsWith("/index.html")).map(file => file.slice(0, -"index.html".length));
  expect(pages).toContain("/");
  await page.goto("/");
  const broken = await page.evaluate(async ({ files, pages }) => {
    const paths = new Set(files);
    const ids = new Map<string, Set<string>>();
    const links: { source: string; path: string; fragment: string }[] = [];
    for (const source of pages) {
      const response = await fetch(source);
      if (!response.ok) throw new Error(`${response.status} ${source}`);
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      ids.set(source, new Set(Array.from(doc.querySelectorAll("[id]"), el => el.id)));
      for (const anchor of doc.querySelectorAll("a[href]")) {
        const url = new URL(anchor.getAttribute("href")!, response.url);
        if (url.origin !== location.origin) continue;
        links.push({ source, path: decodeURIComponent(url.pathname), fragment: decodeURIComponent(url.hash.slice(1)) });
      }
    }
    return links.filter(({ path, fragment }) => {
      const targets = ids.get(path.replace(/\/index\.html$/, "/"));
      if (!targets) return !paths.has(path);
      return fragment && fragment !== "top" && !targets.has(fragment);
    });
  }, { files, pages });
  expect(broken).toEqual([]);
});
