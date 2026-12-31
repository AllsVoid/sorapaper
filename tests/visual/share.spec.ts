import { expect, test, type Page } from "@playwright/test";

const article = "/posts/astro-theme-design/";
const portrait = { width: 375, height: 812 };

async function expectQrInView(page: Page) {
  const qr = page.locator("canvas[data-wechat-qr]");
  await expect.poll(() => qr.evaluate(el =>
    (el as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, 1, 1).data[3]
  )).toBe(255);
  await expect(qr).toBeInViewport({ ratio: 1 });
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test("rotating within the compact layout preserves the open QR code", async ({ page }) => {
  await page.setViewportSize(portrait);
  await page.goto(article);
  await page.locator("[data-share-trigger]").click();
  const toggle = page.locator("[data-wechat-toggle]");
  await toggle.click();
  await expectQrInView(page);
  for (const size of [{ width: 812, height: 375 }, { width: 568, height: 320 }, portrait]) {
    await page.setViewportSize(size);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expectQrInView(page);
    await expect(toggle).toBeFocused();
    await expect(toggle).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".share-panel")).toBeInViewport({ ratio: 1 });
  }
});

test("the desktop QR code is fully visible after rendering", async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto(article);
    await page.locator("[data-share-trigger]").press("Enter");
    await expectQrInView(page);
    await expect(page.locator("[data-share-trigger]")).toBeInViewport({ ratio: 1 });
    await page.mouse.click(4, 4);
    await expect(page.locator(".share-panel")).toBeHidden();
  }
});

test("missing native share and denied clipboard leave a selected manual link", async ({ page }) => {
  await page.setViewportSize(portrait);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText() { throw new DOMException("Denied", "NotAllowedError"); } }
    });
  });
  await page.goto("/posts/en-markdown-extended-preview/");
  const share = page.locator("[data-post-share]");
  await share.locator("[data-share-trigger]").click();
  await share.locator("[data-native-share]").click();
  const input = share.locator("input[readonly]");
  await expect(input).toBeFocused();
  await expect(input).toBeInViewport({ ratio: 1 });
  await expect(input).toHaveValue((await share.getAttribute("data-url"))!);
  expect(await input.evaluate(el => {
    const field = el as HTMLInputElement;
    return field.selectionStart === 0 && field.selectionEnd === field.value.length;
  })).toBe(true);
  await expect(share.getByRole("status")).toContainText("manually");
  await expect(share.locator("[data-copy-link]")).toHaveText("Copy link");
  await page.keyboard.press("Escape");
  await share.locator("[data-share-trigger]").press("Enter");
  await expect(input).toBeHidden();
});

test("cancelling system share does not write to the clipboard", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: undefined });
    Object.defineProperty(navigator, "share", {
      value() { document.body.dataset.cancelled = "true"; throw new DOMException("Cancelled", "AbortError"); }
    });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText() { document.body.dataset.copied = "true"; } }
    });
  });
  await page.goto(article);
  await page.locator("[data-share-trigger]").click();
  await page.locator("[data-native-share]").click();
  await expect(page.locator("body")).toHaveAttribute("data-cancelled", "true");
  await expect(page.locator("body")).not.toHaveAttribute("data-copied", "true");
  await expect(page.locator(".share-panel input")).toBeHidden();
});

test("a QR rendering failure provides the URL and allows another attempt", async ({ page }) => {
  await page.setViewportSize(portrait);
  await page.goto("/posts/zh-astro-theme-design/");
  const share = page.locator("[data-post-share]");
  await share.locator("[data-share-trigger]").click();
  await share.locator("canvas").evaluate(canvas => {
    Object.defineProperty(canvas, "getContext", {
      configurable: true,
      value() { Reflect.deleteProperty(canvas, "getContext"); throw new Error("Canvas unavailable"); }
    });
  });
  const toggle = share.locator("[data-wechat-toggle]");
  await toggle.click();
  await expect(share.getByRole("status")).toContainText("二维码加载失败");
  await expect(share.locator("input[readonly]")).toHaveValue((await share.getAttribute("data-url"))!);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expectQrInView(page);
  await expect(share.locator("input[readonly]")).toBeHidden();
});

test("a failed QR module download leaves a usable manual link", async ({ page }) => {
  await page.setViewportSize(portrait);
  await page.goto(article);
  const share = page.locator("[data-post-share]");
  await share.locator("[data-share-trigger]").click();
  // Only the first QR request is blocked, after the article scripts have loaded.
  await page.route("**/*.js", route => route.abort(), { times: 1 });
  await share.locator("[data-wechat-toggle]").click();
  await expect(share.getByRole("status")).toContainText("QR code unavailable");
  await expect(share.locator("input[readonly]")).toHaveValue((await share.getAttribute("data-url"))!);
  await expect(share.locator("canvas")).toBeHidden();
  await page.reload();
  await share.locator("[data-share-trigger]").click();
  await share.locator("[data-wechat-toggle]").click();
  await expectQrInView(page);
});
