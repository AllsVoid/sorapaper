import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "@playwright/test";
import { dev } from "astro";
import { createTestSite } from "./site";

test("dev search indexes current public posts under site.base without a build", async ({ page }) => {
  test.setTimeout(60000);
  const site = createTestSite("search");
  const blog = join(site, "src/content/blog");
  mkdirSync(blog, { recursive: true });
  writeFileSync(join(site, "sorapaper.ts"), 'export default { site: { base: "/garden" } };');
  const post = (file: string, fields: string, body: string) => writeFileSync(join(blog, file), [
    "---", "title: Fixture", "description: Test", "pubDate: 2026-01-01", fields, "---", body
  ].join("\n"));
  post("one.mdx", "lang: en\nslug: notes/one", 'searchabletext\n\n:::encrypted{password="test"}\nprivateword\n:::');
  post("draft.md", "lang: en\ndraft: true", "privateword");
  post("two.md", "lang: zh", "searchabletext");

  // The shared production preview sets NODE_ENV before Playwright creates its workers.
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  let server: Awaited<ReturnType<typeof dev>> | undefined;
  try {
    server = await dev({ root: site, server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
    const base = `http://127.0.0.1:${server.address.port}/garden`;
    const assets: number[] = [];
    page.on("response", response => {
      if (response.url().includes("/pagefind/")) assets.push(response.status());
    });
    const input = page.locator("[data-search-input]");
    const links = page.locator("[data-search-results] a");
    await page.goto(base + "/?lang=en", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused();
    expect(assets).toEqual([]);
    await input.pressSequentially("searchabletext");
    await expect(links).toHaveAttribute("href", /\/garden\/posts\/notes\/one\/$/, { timeout: 15000 });
    await input.fill("privateword");
    await expect(page.locator("[data-search-status]")).toHaveText("No matching posts yet.");

    post("two.md", "lang: zh", "updatedword");
    await expect.poll(async () => (await page.request.get(base + "/posts/two/")).text()).toContain("updatedword");
    await page.goto(base + "/?lang=zh", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await input.fill("updatedword");
    await expect(links).toHaveAttribute("href", /\/garden\/posts\/two\/$/);
    expect(assets.length).toBeGreaterThan(0);
    expect(assets.every(status => status === 200)).toBe(true);
    expect(existsSync(join(site, "dist/pagefind"))).toBe(false);
  } finally {
    await page.close();
    await server?.stop();
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
    // Let Astro finish its debounced content store writes before removing the site.
    await delay(1000);
    rmSync(site, { recursive: true, force: true, maxRetries: 3 });
  }
});
