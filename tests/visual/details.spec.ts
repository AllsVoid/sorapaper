import { expect, test } from "@playwright/test";

test("long friend names, descriptions and tags fit alongside the avatar", async ({ page }) => {
  await page.goto("/friends/?lang=en");
  const friend = page.locator(".friend:visible").first();
  await friend.evaluate(el => {
    for (const node of el.querySelectorAll("h2, p, span")) node.textContent = "Example".repeat(12);
  });
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(friend.locator("img")).toHaveCSS("width", "58px");
    expect(await friend.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("feed covers retain their proportions when the sidebar appears", async ({ page }) => {
  await page.goto("/?lang=en");
  const card = page.locator(".post-card:visible").first();
  for (const width of [375, 940, 941, 1024, 1152, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => card.evaluate(el => {
      const cover = el.querySelector(".cover")!.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return {
        ratio: Math.round(cover.width / cover.height * 100) / 100,
        centered: Math.abs(cover.top + cover.height / 2 - box.top - box.height / 2) < 1
      };
    }), { message: `Cover layout at ${width}px` }).toMatchObject(width === 375
      ? { ratio: 1 }
      : { ratio: 1.5, centered: true });
  }
});

test("tag counts use the interface language and detail pages use level two post headings", async ({ page }) => {
  for (const [path, count, total] of [
    ["tags/astro/?lang=en", "1 post", 1],
    ["tags/markdown/?lang=zh", "4 篇文章", 4],
    ["tags/design/?lang=zh", "2 篇文章", 2],
    ["series/building-sorapaper/?lang=en", "1 post", 1]
  ] as const) {
    await page.goto("/" + path);
    await expect(page.locator("main header:visible .muted")).toHaveText(count);
    await expect(page.locator(".post-card:visible h2 a")).toHaveCount(total);
  }
});

test("demo profile links have destinations on every feed page", async ({ page }) => {
  for (const path of ["/", "/page/2/"]) {
    await page.goto(path);
    const links = page.locator(".profile:visible .links a");
    await expect(links.first()).toBeVisible();
    expect(await links.evaluateAll(items => items.every(item => {
      const href = item.getAttribute("href")!;
      return !href.startsWith("#") || Boolean(document.getElementById(href.slice(1)));
    }))).toBe(true);
  }
});
