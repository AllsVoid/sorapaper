import { expect, test, type Page } from "@playwright/test";

// [left edge, width] in CSS pixels. Text height varies with the platform's fonts.
const layouts = [
  {
    viewport: { width: 1440, height: 900 },
    container: [144, 1152], posts: [144, 818], sidebar: [984, 312],
    article: [302, 835], series: [144, 138], toc: [1158, 138],
    timelineCard: [398, 898], seriesCard: [144, 568]
  },
  {
    viewport: { width: 375, height: 812 },
    container: [11, 353], posts: [11, 353], sidebar: [11, 353],
    article: [11, 353], series: [11, 353], toc: null,
    timelineCard: [89, 275], seriesCard: [11, 353]
  }
] as const;

const palettes = {
  light: { text: "rgb(39, 48, 74)", surface: "rgba(255, 255, 255, 0.74)" },
  dark: { text: "rgb(244, 246, 255)", surface: "rgba(27, 31, 53, 0.72)" }
};

async function column(page: Page, selector: string, expected: readonly [number, number]) {
  const element = page.locator(selector).filter({ visible: true }).first();
  await expect(element).toBeVisible();
  const box = await element.evaluate(el => {
    const { left, width, top, bottom } = el.getBoundingClientRect();
    return { left, width, top, bottom };
  });
  expect([Math.round(box.left), Math.round(box.width)], selector).toEqual(expected);
  return box;
}

async function capture(page: Page, name: string, locale: string) {
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("h1:visible")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await page.screenshot({ path: test.info().outputPath(name + ".png"), fullPage: true, animations: "disabled" });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime("2027-01-01T12:00:00Z");
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

for (const layout of layouts) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`${layout.viewport.width} ${colorScheme}`, () => {
      test.use({ viewport: layout.viewport, colorScheme });

      for (const locale of ["zh", "en"]) {
        const prefix = locale === "zh" ? "zh-" : "";
        const language = `[data-lang="${locale}"]`;

        test(`${locale} home and search`, async ({ page }) => {
          if (layout.viewport.width === 375 && locale === "en") {
            await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
              get() { throw new DOMException("Storage blocked", "SecurityError"); }
            }));
          }
          await page.goto("/");
          if (locale === "en") await page.locator("[data-locale-toggle]").click();
          await capture(page, "home", locale);
          const header = page.locator(".site-header");
          await expect(header).toHaveCSS("position", "sticky");
          await expect(header).toHaveCSS("background-color", palettes[colorScheme].surface);
          await expect(header).toHaveCSS("color", palettes[colorScheme].text);
          await expect(header).toHaveCSS("border-radius", "28px");
          await expect(header).toHaveCSS("backdrop-filter", "blur(18px)");
          expect((await column(page, ".site-header", layout.container)).top).toBe(16);
          await expect(header.locator('.nav a[href="/archive/"]')).toBeVisible();
          await column(page, `${language} .hero .art`, layout.sidebar);
          const posts = await column(page, `${language} .posts`, layout.posts);
          const profile = await column(page, `${language} .profile`, layout.sidebar);
          if (layout.viewport.width === 375) expect(profile.top).toBeGreaterThan(posts.bottom);
          await expect(page.locator(`${language} .sidebar dl`)).toBeVisible();
          await expect(page.locator(`${language} .categories`)).toBeVisible();
          await column(page, `${language} .updates`, layout.sidebar);
          await expect(page.locator(`${language} .post-card h3 a`).first()).toBeVisible();

          const root = page.locator("html");
          for (const scheme of ["sakura", "moon", "ocean", "paper"]) {
            await page.locator("[data-scheme-toggle]").click();
            await expect(root).toHaveAttribute("data-scheme", scheme);
            if (colorScheme === "dark") {
              expect(await root.evaluate(el => getComputedStyle(el).getPropertyValue("--bg-soft").trim())).toBe("#1b1d36");
            }
          }
          await page.locator("[data-theme-toggle]").click();
          await expect(header).toHaveCSS("color", palettes[colorScheme === "dark" ? "light" : "dark"].text);
          await page.locator("[data-theme-toggle]").click();
          await expect(header).toHaveCSS("color", palettes[colorScheme].text);

          await page.keyboard.press("Control+k");
          const input = page.locator("[data-search-input]");
          await expect(input).toBeFocused();
          await input.fill("Astro");
          const results = page.locator("[data-search-results]");
          await expect(results.locator(`a[href$="/posts/${prefix}astro-theme-design/"]`)).toBeVisible();
          await page.keyboard.press("ArrowDown");
          await expect(results.locator("a").first()).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(page.locator("[data-search-dialog]")).toBeHidden();
        });

        test(`${locale} archive views`, async ({ page }) => {
          await page.goto(`/archive/?lang=${locale}`);
          const archive = page.locator(`main section${language}`);
          await capture(page, "timeline", locale);
          await column(page, ".timeline-item", layout.timelineCard);
          await expect(archive.locator(".series-grid")).toBeHidden();
          await archive.locator('a[href="#series"]').press("Enter");
          await expect(archive.locator(".groups")).toBeHidden();
          await capture(page, "series", locale);
          await column(page, "a.series-card", layout.seriesCard);
          await archive.locator('a[href="#top"]').press("Enter");
          await expect(archive.locator(".groups")).toBeVisible();
        });

        test(`${locale} articles with and without a table of contents`, async ({ page }) => {
          await page.goto(`/posts/${prefix}astro-theme-design/`);
          await capture(page, "article", locale);
          await column(page, ".article-header .inner", layout.article);
          const body = await column(page, ".article-content", layout.article);
          const series = await column(page, ".series-navigation", layout.series);
          if (layout.toc) {
            await column(page, ".toc", layout.toc);
          } else {
            await expect(page.locator(".toc")).toBeHidden();
            expect(series.top).toBeGreaterThan(body.bottom);
          }
          await page.goto(`/posts/${prefix}slow-living/`);
          await capture(page, "no-toc", locale);
          await expect(page.locator(".toc")).toHaveCount(0);
          await column(page, ".article-content", layout.article);
          await expect(page.locator(".article-content > p").first()).toBeVisible();

          const other = locale === "zh" ? "en" : "zh";
          await page.goto(other === "en" ? "/posts/soft-ui/" : "/posts/zh-soft-ui/");
          await expect(page.locator("html")).toHaveAttribute("lang", other);
          await page.locator(".article-header .tags").getByRole("link", { name: other === "en" ? "Design" : "设计" }).click();
          await expect(page.locator("html")).toHaveAttribute("lang", locale);
          await expect(page.locator("main .post-card:visible")).toHaveCount(2);
          expect(await page.evaluate(() => localStorage.getItem("locale"))).toBe(locale);
        });
      }
    });
  }
}
