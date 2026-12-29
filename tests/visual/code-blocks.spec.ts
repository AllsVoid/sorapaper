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
  await toggle.click();
  await expect.poll(width).toBeGreaterThan(original);
  const copy = block.locator("[data-code-copy]");
  await copy.click();
  await expect(block.page().locator("body")).toHaveAttribute("data-clipboard", (await copy.getAttribute("data-code"))!);
  expect(await block.evaluate(node => {
    const box = node.getBoundingClientRect();
    const card = node.closest(".space-card, .article-content.glass")!.getBoundingClientRect();
    return box.left >= card.left && box.right <= card.right;
  })).toBe(true);
  await toggle.click();
  await expect.poll(width).toBe(original);
}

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
