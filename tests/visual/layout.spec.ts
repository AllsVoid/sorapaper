import { expect, test, type Page } from "@playwright/test";

// [left edge, width] in CSS pixels. Text height varies with the platform's fonts.
const layouts = [
  {
    viewport: { width: 1440, height: 900 },
    container: [144, 1152], posts: [144, 818], sidebar: [984, 312],
    art: [812, 484], article: [344, 752], series: [144, 180], toc: [1116, 180],
    timelineCard: [398, 898], seriesCard: [144, 568]
  },
  {
    viewport: { width: 375, height: 812 },
    container: [11, 353], posts: [11, 353], sidebar: [11, 353],
    art: [124, 240], article: [11, 353], series: [11, 353], toc: null,
    timelineCard: [89, 275], seriesCard: [11, 353]
  }
] as const;

const palettes = {
  light: { text: "rgb(39, 48, 74)", surface: "rgba(255, 255, 255, 0.86)" },
  dark: { text: "rgb(240, 242, 250)", surface: "rgba(28, 32, 48, 0.88)" }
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

test("the sky fades into the page without a seam in all palettes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/friends/");
  const root = page.locator("html");
  const edge = await root.evaluate(el => parseFloat(getComputedStyle(el).fontSize) * 40);
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator("[data-theme-toggle]").click();
    for (const scheme of ["paper", "sakura", "moon", "ocean"]) {
      await expect(root).toHaveAttribute("data-scheme", scheme);
      // The diagonal gradient used to end abruptly on the left at 40rem.
      const strip = await page.screenshot({ clip: { x: 4, y: edge - 1, width: 1, height: 2 }, animations: "disabled" });
      const delta = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = new OffscreenCanvas(1, 2).getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        const pixels = ctx.getImageData(0, 0, 1, 2).data;
        return Math.max(...[0, 1, 2].map(i => Math.abs(pixels[i] - pixels[i + 4])));
      }, [...strip]);
      expect(delta, mode + " " + scheme).toBeLessThanOrEqual(2);
      await page.locator("[data-scheme-toggle]").click();
    }
  }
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
          await expect(header).toHaveCSS("border-radius", "20px");
          await expect(header).toHaveCSS("backdrop-filter", "blur(12px)");
          expect((await column(page, ".site-header", layout.container)).top).toBe(16);
          const menu = header.locator('[popovertarget="site-nav"]');
          const archive = header.locator('.nav a[href="/archive/"]');
          if (layout.viewport.width === 375) {
            await expect(header).toHaveCSS("height", "58px");
            await expect(archive).toBeHidden();
            await menu.press("Enter");
            await expect(archive).toBeVisible();
            await page.keyboard.press("Tab");
            await expect(header.locator(".nav a").first()).toBeFocused();
            await page.keyboard.press("Escape");
            await expect(menu).toBeFocused();
            await expect(archive).toBeHidden();
          } else {
            await expect(menu).toBeHidden();
            await expect(archive).toBeVisible();
          }
          await column(page, `${language} .hero .art`, layout.art);
          const posts = await column(page, `${language} .posts`, layout.posts);
          const profile = await column(page, `${language} .profile`, layout.sidebar);
          if (layout.viewport.width === 375) expect(profile.top).toBeGreaterThan(posts.bottom);
          await expect(page.locator(`${language} .sidebar dl`)).toBeVisible();
          await expect(page.locator(`${language} .categories`)).toBeVisible();
          await column(page, `${language} [data-module="recentUpdates"]`, layout.sidebar);
          await column(page, `${language} [data-module="moments"]`, layout.sidebar);
          const moments = page.locator(`${language} .sidebar section:has(dl) + [data-module="moments"]`);
          await expect(moments.locator("li")).toHaveCount(2);
          await expect(moments.locator("li").first()).toContainText(locale === "zh" ? "桌上只留一张便签" : "One sticky note");
          await expect(moments.locator("li").last()).toContainText(locale === "zh" ? "给图片示例选了三张小画" : "Three little drawings");
          await expect(moments.locator(".more")).toHaveAttribute("href", "/moments/");
          await expect(page.locator(`${language} .moment-link`)).toBeVisible({ visible: layout.viewport.width === 375 });
          const first = page.locator(`${language} .post-card`).first();
          await expect(first.locator("h3")).toBeInViewport({ ratio: 1 });
          await expect(first.locator("p")).toBeInViewport();
          await expect(first.locator(".pin")).toHaveAttribute("aria-label", locale === "zh" ? "置顶" : "Pinned");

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
          const placeholder = await input.evaluate(el => getComputedStyle(el, "::placeholder").color);
          expect(placeholder).toBe(colorScheme === "dark" ? "rgb(173, 181, 204)" : "rgb(89, 100, 122)");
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
            const anchors = page.locator(".article-content h2 [data-heading-anchor]");
            await expect(anchors.first()).toBeVisible();
            expect(await anchors.evaluateAll(links => links.every(link => {
              const heading = link.parentElement!;
              const anchor = link.getBoundingClientRect();
              return anchor.top < heading.getBoundingClientRect().top + parseFloat(getComputedStyle(heading).lineHeight)
                && anchor.right <= window.innerWidth;
            }))).toBe(true);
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

test("leaving mobile navigation reveals the focused link and search returns to the menu", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/archive/?lang=en");
  const opener = page.locator('[popovertarget="site-nav"]');
  const nav = page.locator("#site-nav");
  await opener.press("Enter");
  await nav.locator("a").last().press("Tab");
  await expect(page.locator(".views:visible a").first()).toBeFocused();
  await expect(nav).toBeHidden();
  await opener.press("Enter");
  await nav.locator("a").first().press("Shift+Tab");
  await expect(opener).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(nav).toBeHidden();
  await opener.press("Enter");
  await nav.locator("a").first().press("Control+k");
  await expect(page.locator("[data-search-input]")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await expect(nav).toBeHidden();
});

test("moment permalinks reveal the target language without changing the stored locale", async ({ page }) => {
  await page.goto("/moments/#moment-desk-en");
  await expect(page.locator("#moment-desk-en")).toBeInViewport();
  await expect(page.locator("html")).toHaveAttribute("data-locale", "en");
  expect(await page.evaluate(() => localStorage.getItem("locale"))).toBe("zh");
  await page.goto("/moments/#moment-sky");
  await expect(page.locator("#moment-sky")).toBeInViewport();
  await expect(page.locator("html")).toHaveAttribute("data-locale", "zh");
  await page.goto("/moments/?lang=en#moment-desk-en");
  await expect(page.locator("#moment-desk-en")).toBeInViewport();
});

test.describe("mobile navigation without scripts", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });

  test("a shared English moment stays visible without JavaScript", async ({ page }) => {
    await page.goto("/moments/#moment-desk-en");
    await expect(page.locator("#moment-desk-en")).toBeInViewport();
    await expect(page.locator("#moment-desk")).toBeHidden();
  });

  test("an open menu cannot intercept desktop content after resize", async ({ page }) => {
    await page.goto("/");
    await page.locator('[popovertarget="site-nav"]').click();
    await page.setViewportSize({ width: 1200, height: 820 });
    await expect(page.locator(".nav a").first()).toBeInViewport({ ratio: 1 });
    await page.locator('.section-title:visible a[href="/archive/"]').click({ timeout: 3000 });
    await expect(page).toHaveURL(/\/archive\//);
  });

  test("the native menu reaches both archive views", async ({ page }) => {
    await page.goto("/");
    await page.locator('[popovertarget="site-nav"]').click();
    await page.locator('.nav a[href="/archive/"]').click();
    await expect(page.locator(".groups:visible")).toHaveCount(1);
    await page.locator('.views:visible a[href="#series"]').click();
    await expect(page.locator(".series-grid:visible")).toHaveCount(1);
    await expect(page.locator(".groups:visible")).toHaveCount(0);
  });
});

test("a frequent tag fits on one line on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/tags/");
  const tag = page.locator(".weighted-tag-cloud:visible").getByText("Markdown", { exact: true });
  await expect(tag).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await tag.evaluate(el => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true);
});

test("English navigation fits above the menu breakpoint and series counts agree", async ({ page }) => {
  await page.setViewportSize({ width: 1025, height: 820 });
  await page.goto("/archive/?lang=en#series");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".nav").getByText("RSS", { exact: true }).filter({ visible: true })).toBeInViewport({ ratio: 1 });
  expect(await page.locator(".nav").evaluate(nav => nav.scrollWidth <= nav.clientWidth)).toBe(true);
  const series = page.locator(".series-card:visible");
  await expect(series.locator("span")).toHaveText(["1 post", "4 posts"]);
  await series.first().click();
  await expect(page.locator("main header:visible .muted")).toHaveText("1 post");
});

for (const { viewport } of layouts) {
  test.describe(`${viewport.width} secondary pages`, () => {
    const mobile = viewport.width === 375;
    const locale = mobile ? "en" : "zh";
    test.use({ viewport, colorScheme: mobile ? "dark" : "light" });

    test("the second page starts with posts and the footer ends short pages", async ({ page }) => {
      await page.goto(`/page/2/?lang=${locale}`);
      await capture(page, "second-page", locale);
      await expect(page.locator(".hero")).toHaveCount(0);
      await expect(page.locator(".section-title h1:visible")).toHaveCount(1);
      await expect(page.locator(".post-card:visible h2").first()).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.pagination:visible [rel="prev"]')).toHaveAttribute("href", "/");
      await page.goto("/friends/");
      const footer = page.locator(".site-footer");
      await expect(footer.locator(".footer-line").first()).toContainText("SoraPaper · ");
      expect(await footer.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(viewport.height);
    });

    test("personal links lead to the photo grid and a scrollable history", async ({ page }) => {
      await page.goto(`/about/?lang=${locale}`);
      await capture(page, "about", locale);
      const links = page.locator(".space-nav:visible a");
      await expect(links).toHaveCount(5);
      await expect(links.last()).toBeInViewport();
      await page.locator('.space-nav:visible a[href="/photos/"]').click();
      await capture(page, "photos", locale);
      await expect(page.locator('.space-nav:visible [aria-current="page"]')).toHaveAttribute("href", "/photos/");
      expect(await page.locator(".photo").evaluateAll(items =>
        new Set(items.map(el => Math.round(el.getBoundingClientRect().left))).size
      )).toBe(mobile ? 1 : 2);
      await page.locator('.space-nav:visible a[href="/stats/"]').click();
      await capture(page, "stats", locale);
      const history = page.locator(".stats:visible .scroll");
      expect(await history.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(mobile);
      await history.locator("thead th").last().scrollIntoViewIfNeeded();
      await expect(history.locator("tbody th").first()).toBeInViewport();
    });
  });
}

for (const { width, height, locale, colorScheme } of [
  { width: 375, height: 812, locale: "en", colorScheme: "dark" },
  { width: 320, height: 568, locale: "zh", colorScheme: "light" },
  { width: 844, height: 390, locale: "en", colorScheme: "light" }
] as const) {
  test.describe(`${width} share panel`, () => {
    test.use({ viewport: { width, height }, colorScheme, hasTouch: true });

    test("touch actions fit, WeChat expands on demand and Escape restores focus", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "share", { value: undefined });
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText(text: string) { document.body.dataset.clipboard = text; } }
        });
      });
      await page.goto(`/posts/${locale === "zh" ? "zh-" : ""}astro-theme-design/`);
      const share = page.locator("[data-post-share]");
      const trigger = share.locator("[data-share-trigger]");
      const panel = share.locator(".share-panel");
      const toggle = share.locator("[data-wechat-toggle]");
      const qr = share.locator("canvas[data-wechat-qr]");
      await trigger.tap();
      await expect(panel).toBeVisible();
      await expect(panel).toBeInViewport({ ratio: 1 });
      await expect(qr).toBeHidden();
      const actions = panel.locator(".share-actions > *");
      await expect(actions).toHaveCount(8);
      expect(await actions.evaluateAll(items => {
        const controls = items as HTMLElement[];
        return controls.every(item => item.offsetHeight >= 44) && new Set(controls.map(item => item.offsetLeft)).size === 2;
      })).toBe(true);
      if (height > width) await expect(toggle).toBeInViewport({ ratio: 1 });
      await share.locator("[data-native-share]").tap();
      await expect(page.locator("body")).toHaveAttribute("data-clipboard", (await share.getAttribute("data-url"))!);
      await toggle.tap();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect.poll(() => qr.evaluate(canvas => (canvas as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, 1, 1).data[3])).toBe(255);
      await expect(qr).toBeInViewport({ ratio: 1 });
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await expect(panel).toBeHidden();
      await trigger.press("Enter");
      await expect(qr).toBeHidden();
      await expect(panel.locator("[data-copy-link]")).toBeInViewport({ ratio: 1 });
      // Chrome can finish a tap at the viewport edge without synthesizing a click.
      await page.evaluate(() => {
        document.addEventListener("touchend", event => event.preventDefault(), { once: true, passive: false });
      });
      await page.touchscreen.tap(4, 4);
      await expect(panel).toBeHidden();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  });
}

test("an open share panel switches between mobile and desktop QR layouts", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/posts/zh-astro-theme-design/");
  await page.locator("[data-share-trigger]").press("Enter");
  const toggle = page.locator("[data-wechat-toggle]");
  const qr = page.locator("[data-wechat-qr]");
  await expect(toggle).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(toggle).toBeHidden();
  await expect(qr).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(qr).toBeHidden();
  await toggle.press("Space");
  await expect(qr).toBeInViewport({ ratio: 1 });
  await toggle.press("Space");
  await expect(qr).toBeHidden();
});

test("navigation remains reachable with larger browser fonts", async ({ page }) => {
  const client = await page.context().newCDPSession(page);
  for (const standard of [24, 32]) {
    await client.send("Page.setFontSizes", { fontSizes: { standard } });
    await page.goto("/?lang=en");
    for (const width of [320, 375, 1025]) {
      await page.setViewportSize({ width, height: 820 });
      const menu = page.locator('[popovertarget="site-nav"]');
      await expect(menu).toBeInViewport({ ratio: 1 });
      const logo = await page.locator(".brand img").boundingBox();
      expect(logo!.width).toEqual(logo!.height);
      expect(logo!.width).toBeGreaterThan(0);
      await menu.click();
      await expect(page.locator(".nav a").first()).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
});
