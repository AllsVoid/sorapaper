import { expect, test } from "@playwright/test";

const mediaPath = "/posts/markdown-extended-media/";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
});

for (const lang of ["zh", "en"] as const) {
  test(lang + " blocked iframe embeds keep usable links and fit small screens", async ({ page }) => {
    await page.emulateMedia({ colorScheme: lang === "en" ? "dark" : "light" });
    await page.addInitScript(locale => localStorage.setItem("locale", locale), lang);
    await page.goto(lang === "zh" ? mediaPath : "/posts/en-markdown-extended-media/");
    for (const width of [320, 375, 414, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const [provider, href] of Object.entries({
        spotify: "https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl",
        bilibili: "https://www.bilibili.com/video/BV1B7411m7LV",
        youtube: "https://www.youtube.com/watch?v=M7lc1UVf-VE"
      })) {
        const figure = page.locator(".media-provider-" + provider);
        const link = figure.getByRole("link");
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute("href", href);
        const frame = await figure.locator("iframe").boundingBox();
        expect(frame).toBeTruthy();
        expect(frame!.x).toBeGreaterThanOrEqual(0);
        expect(frame!.x + frame!.width).toBeLessThanOrEqual(width);
        if (provider === "youtube") {
          expect(frame!.height).toBeGreaterThanOrEqual(200);
          expect(frame!.width).toBeGreaterThanOrEqual(200);
        }
      }
    }
  });
}

test("music waits for play, keeps the source link and stops on a failed track", async ({ page }) => {
  const requests: string[] = [];
  const tracks = [1, 2, 3].map(id => ({ title: "Demo " + id, author: "Test", url: "https://media.invalid/" + id }));
  await page.route("https://api.i-meto.com/**", route => route.fulfill({ json: tracks }));
  await page.route("https://media.invalid/**", route => {
    requests.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 404, body: "" });
  });
  await page.goto(mediaPath);
  const playlist = page.locator("figure:has(meting-js[type=playlist])");
  const link = playlist.getByRole("link");
  await expect(link).toHaveAttribute("href", "https://music.163.com/playlist?id=14334890278");
  await expect(playlist.locator(".aplayer-title")).toHaveText("Demo 1");
  await expect(link).toBeVisible();
  expect(requests).toEqual([]);
  await playlist.locator(".aplayer-pic").click();
  await expect(playlist.getByRole("status")).toContainText("当前歌曲暂时无法播放");
  // APlayer's default error handler switches to the next track after two seconds.
  await page.waitForTimeout(2300);
  await expect(playlist.locator(".aplayer-title")).toHaveText("Demo 1");
  await expect(link).toBeVisible();
  expect(requests).toEqual(["/1"]);
  await playlist.getByRole("button", { name: "重试" }).click();
  await expect.poll(() => requests).toEqual(["/1", "/1"]);
  await expect(playlist.getByRole("status")).toBeVisible();
});

test("music metadata failures can be retried in English", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("locale", "en"));
  let available = false;
  await page.route("https://api.i-meto.com/**", route => available
    ? route.fulfill({ json: [{ name: "Demo", url: "https://media.invalid/test" }] })
    : route.fulfill({ status: 503, body: "" }));
  await page.goto("/posts/en-markdown-extended-media/");
  const player = page.locator(".media-provider-qq");
  await expect(player.getByRole("status")).toContainText("Unable to load track details");
  await expect(player.getByRole("link")).toBeVisible();
  available = true;
  await player.getByRole("button", { name: "Retry" }).click();
  await expect(player.locator(".aplayer-title")).toHaveText("Demo");
  await expect(player.getByRole("status")).toBeHidden();
});

test("local audio never requests empty or inline lyrics as a URL", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (["xhr", "media"].includes(request.resourceType())) requests.push(request.url());
  });
  await page.route(mediaPath, async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/<meting-js [^>]+>/g, tag =>
      '<meting-js url="/example.mp3" name="Local" preload="none"' +
      (tag.includes("playlist") ? ' lyric="[00:00.00]Example"' : "") + ">");
    await route.fulfill({ response, body });
  });
  await page.goto(mediaPath);
  await expect(page.locator(".aplayer-title")).toHaveCount(3);
  await expect(page.locator(".aplayer-withlrc")).toHaveCount(1);
  await expect(page.locator(".aplayer-withlrc .aplayer-lrc")).toContainText("Example");
  expect(requests).toEqual([]);
});

test.describe("static galleries", () => {
  test.use({ javaScriptEnabled: false });

  for (const width of [375, 1440]) {
    test(width + " both layouts show all images and captions without JavaScript", async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.goto(width === 375 ? "/posts/markdown-extended-images/" : "/posts/en-markdown-extended-images/");
      for (const layout of ["carousel", "stack"]) {
        const gallery = page.locator(".gallery-" + layout);
        await expect(gallery).not.toHaveAttribute("tabindex");
        await expect(gallery.locator(".gallery-control:visible, .gallery-meta:visible")).toHaveCount(0);
        const items = gallery.locator("[data-gallery-item]");
        await expect(items).toHaveCount(3);
        const bounds = await gallery.boundingBox();
        let bottom = bounds!.y;
        for (const item of await items.all()) {
          await expect(item).toHaveCSS("opacity", "1");
          await expect(item.locator(".image-block-caption")).toHaveCSS("opacity", "1");
          await expect(item.locator("img")).toBeVisible();
          const box = await item.boundingBox();
          expect(box!.y).toBeGreaterThanOrEqual(bottom - 1);
          expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
          expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
          bottom = box!.y + box!.height;
        }
        expect(bottom).toBeLessThanOrEqual(bounds!.y + bounds!.height + 1);
      }
    });
  }
});

test("galleries remain interactive when Live Photos are blocked and storage is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } });
  });
  await page.goto("/posts/markdown-extended-images/");
  const cover = page.locator(".is-live-photo-error .live-photo-fallback").first();
  await expect(cover).toBeVisible();
  await expect(cover).toHaveCSS("opacity", "1");
  for (const layout of ["carousel", "stack"]) {
    const gallery = page.locator(".gallery-" + layout);
    await expect(gallery).toHaveAttribute("tabindex", "0");
    await gallery.locator("[data-gallery-next]").click();
    await expect(gallery.locator("[data-gallery-counter]")).toHaveText("2 / 3");
    await expect(gallery.locator("[data-gallery-item]").nth(1)).toHaveClass(/is-active/);
    await expect(gallery.locator("[data-gallery-item][inert]")).toHaveCount(2);
    await gallery.press("ArrowLeft");
    await expect(gallery.locator("[data-gallery-counter]")).toHaveText("1 / 3");
  }
});
