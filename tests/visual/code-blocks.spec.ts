import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test, type Locator } from "@playwright/test";
import { build, preview } from "astro";

let site: string;
let server: Awaited<ReturnType<typeof preview>>;

// The demo moments have no code. Build a real encrypted moment without changing the demo.
test.beforeAll(async () => {
  const root = resolve(import.meta.dirname, "../..");
  mkdirSync(join(root, "tmp"), { recursive: true });
  site = mkdtempSync(join(root, "tmp/visual-code-"));
  for (const path of ["astro.config.ts", "package.json", "tsconfig.json", "src"]) {
    cpSync(join(root, path), join(site, path), {
      recursive: true,
      filter: file => file !== join(root, "src/content") && !file.endsWith(".test.ts")
    });
  }
  writeFileSync(join(site, "sorapaper.ts"), "export default " + JSON.stringify({
    space: { moments: true },
    appearance: { fonts: { site: "Arial, sans-serif", mono: '"Courier New", monospace' } },
    ui: { zh: { code: { copy: "拷贝", copyLabel: "拷贝代码" } } },
    customSchemes: {
      sakura: { dark: { primary: "#99ff00" } },
      moon: { dark: { primary: "#ffff22" } },
      ocean: { dark: { primary: "#77dd55" } },
      paper: { primary: "#325e71" }
    }
  }));
  mkdirSync(join(site, "src/content/moments"), { recursive: true });
  writeFileSync(join(site, "src/content/moments/code.md"), [
    "---", "date: 2026-01-01", "---", "~~~ts", "const visible = 1;", "~~~", "",
    "[Jump](#footnote-label)", "", "## Footnote Label", "",
    ':::encrypted{password="demo"}', "~~~ts", "const hidden = 2;", "~~~", "",
    "Private note[^1]", ":::", "", "[^1]: Public definition"
  ].join("\n"));
  await build({ root: site, logLevel: "error" });
  server = await preview({ root: site, server: { host: "127.0.0.1", port: 0 } });
});

test.afterAll(async () => {
  await server?.stop();
  if (site) rmSync(site, { recursive: true, force: true, maxRetries: 3 });
});

test("a custom site stack covers the page and moments while code uses its own stack", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${server.port}/moments/`);
  for (const selector of [".brand", "h1:visible", ".article-content h2:not(.sr-only)", "[data-code-copy]"]) {
    await expect(page.locator(selector)).toHaveCSS("font-family", "Arial, sans-serif");
  }
  for (const selector of [".code-window-title", "pre", "pre code"]) {
    await expect(page.locator(selector)).toHaveCSS("font-family", '"Courier New", monospace');
  }
});

test("moment heading and footnote links reach their own targets after unlock", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${server.port}/moments/`);
  await page.getByRole("link", { name: "Jump" }).click();
  await expect(page.locator(":target")).toHaveText("Footnote Label");
  await expect(page.locator("[data-footnote-ref]")).toHaveCount(0);
  await page.locator("[data-encrypted-password]").fill("demo");
  await page.locator("[data-encrypted-form] button").click();
  await page.locator("[data-footnote-ref]").click();
  await expect(page.locator(":target")).toContainText("Public definition");
  await page.locator("[data-footnote-backref]").click();
  await expect(page.locator("[data-footnote-ref]:target")).toHaveCount(1);
});

async function checkControls(block: Locator) {
  const width = () => block.evaluate(node => node.getBoundingClientRect().width);
  const original = await width();
  const toggle = block.locator("[data-code-expand]");
  await expect(toggle).toHaveAccessibleName("展开代码块");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAccessibleName("收起代码块");
  await expect.poll(width).toBeGreaterThan(original);
  const copy = block.locator("[data-code-copy]");
  await expect(copy).toHaveText(block.page().url().endsWith("/moments/") ? "拷贝" : "复制");
  await copy.click();
  await expect(block.page().locator("body")).toHaveAttribute("data-clipboard", (await copy.getAttribute("data-code"))!);
  expect(await block.evaluate(node => {
    const box = node.getBoundingClientRect();
    const card = node.closest(".space-card, .article-content.glass")!.getBoundingClientRect();
    return box.left >= card.left && box.right <= card.right;
  })).toBe(true);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName("展开代码块");
  await expect.poll(width).toBe(original);
}

test.describe("touch code toolbar", () => {
  test.use({ hasTouch: true });
  for (const locale of ["en", "zh"]) {
    test(locale + " filenames, links and actions fit at phone widths", async ({ page }) => {
      const en = locale === "en";
      await page.goto("/posts/" + (en ? "en-" : "") + "markdown-extended-code/");
      await page.evaluate(() => document.fonts.ready);
      const block = page.locator(".code-window").first();
      const toggle = block.locator("[data-code-expand]");
      await expect(block.locator(".code-window-title")).toHaveText("hello.js");
      await expect(block.locator(".code-window-link")).toHaveText(en ? "View source" : "查看源码");
      await expect(block.locator("[data-code-copy]")).toHaveAccessibleName(en ? "Copy code" : "复制代码");
      await expect(toggle).toHaveAccessibleName(en ? "Expand code block" : "展开代码块");
      for (const width of [320, 360, 375, 414]) {
        await page.setViewportSize({ width, height: 812 });
        await expect.poll(() => page.locator(".code-window-header").evaluateAll(headers =>
          headers.every(header => {
            const title = header.querySelector<HTMLElement>(".code-window-title")!;
            const actions = header.querySelector<HTMLElement>(".code-window-actions")!;
            const line = parseFloat(getComputedStyle(title).lineHeight);
            return title.clientWidth > 0 && title.scrollWidth <= title.clientWidth &&
              getComputedStyle(title).textTransform === "none" && title.offsetHeight <= Math.ceil(line) &&
              actions.offsetHeight === 44 && header.scrollWidth <= header.clientWidth;
          })
        )).toBe(true);
        const secondRow = await block.evaluate(el => {
          const title = el.querySelector(".code-window-title")!.getBoundingClientRect();
          return el.querySelector(".code-window-actions")!.getBoundingClientRect().top >= title.bottom;
        });
        expect(secondRow).toBe(width < 414);
      }
      await toggle.tap();
      await expect(toggle).toHaveAccessibleName(en ? "Collapse code block" : "收起代码块");
      await expect(toggle.locator("path").last()).toBeVisible();
      await toggle.tap();
      await expect(toggle.locator("path").first()).toBeVisible();
      const longName = "a-very-long-filename-".repeat(5) + ".ts";
      await block.locator(".code-window-title").evaluate((el, name) => { el.textContent = name; }, longName);
      expect(await block.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    });
  }
});

for (const width of [375, 1440, 1920, 2560]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${width} ${colorScheme} article and moment code controls`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
        value: { writeText(text: string) { document.body.dataset.clipboard = text; } }
      }));
      await page.goto("/posts/markdown-extended-code/");
      const blocks = page.locator("[data-code-block]");
      await checkControls(blocks.first());

      await page.goto(`http://127.0.0.1:${server.port}/moments/`);
      await expect(blocks).toHaveCount(1);
      await checkControls(blocks.first());
      await page.locator("[data-encrypted-password]").fill("demo");
      await page.locator("[data-encrypted-form] button").click();
      await expect(blocks).toHaveCount(2);
      await checkControls(blocks.last());
      expect(await page.pageErrors()).toEqual([]);
    });
  }
}

test("custom dark palettes override built-in colors in the production CSS", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${server.port}/`);
  const root = page.locator("html");
  const color = () => root.evaluate(el => getComputedStyle(el).getPropertyValue("--primary").trim().toLowerCase());
  await page.emulateMedia({ colorScheme: "light" });
  if (await root.getAttribute("data-theme") === "dark") await page.locator("[data-theme-toggle]").click();
  expect(await color()).toBe("#325e71");
  await page.locator("[data-theme-toggle]").click();
  expect(await color()).toBe("#b7aeff");
  for (const expected of ["#99ff00", "#ffff22", "#77dd55"]) {
    await page.locator("[data-scheme-toggle]").click();
    expect(await color()).toBe(expected);
  }
});
