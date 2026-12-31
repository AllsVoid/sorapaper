import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test("mobile Tab visits the post before its series and keeps saved reading progress", async ({ page }) => {
  const path = "/posts/en-markdown-extended-preview/";
  const key = "sorapaper:reading:en:/";
  const other = { path: "/posts/astro-theme-design/", ratio: 0.3 };
  const history = [{ path, ratio: 0.53 }, other];
  await page.goto(path);
  await page.evaluate(({ key, history }) => localStorage.setItem(key, JSON.stringify(history)), { key, history });
  await page.reload();
  await page.locator("[data-dismiss]").press("Tab");
  await expect(page.locator(".article-content :focus")).toHaveCount(1);

  // Move from the last link in the body into the series by keyboard.
  await page.locator(".article-content a:visible").last().evaluate(link =>
    (link as HTMLAnchorElement).focus({ preventScroll: true }));
  await page.keyboard.press("Tab");
  await expect(page.locator(".series-aside a").first()).toBeFocused();
  await page.waitForTimeout(500);
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "[]"), key);
  expect(await saved()).toEqual(history);
  await page.mouse.move(2, 2);
  await page.mouse.wheel(0, 2000);
  await expect.poll(saved).toEqual([other]);
});

test("page and article share the site font until a reader selects an alternate typeface", async ({ page }) => {
  await page.goto("/");
  const family = (selector: string) => page.locator(selector).first().evaluate(el => getComputedStyle(el).fontFamily);
  const site = await family("html");
  for (const selector of [".brand", ".hero:visible h1", ".post-card:visible h3", ".post-card:visible p"]) {
    await expect(page.locator(selector).first()).toHaveCSS("font-family", site);
  }

  await page.goto("/posts/zh-astro-theme-design/");
  const text = ".article-content > p";
  const code = ".article-content code";
  const mono = await family(code);
  expect(mono).not.toBe(site);
  for (const selector of [".article-header h1", ".article-header p", text, ".article-content h2", ".sample"]) {
    await expect(page.locator(selector).first()).toHaveCSS("font-family", site);
  }

  const open = page.locator("[data-reader-open]");
  const choice = (value: string) => page.locator(`[data-reader] input[name=font][value=${value}]`);
  await open.click();
  await expect(choice("standard")).toBeChecked();
  await choice("serif").locator("..").click();
  const serif = await family(text);
  expect(serif).not.toBe(site);
  await expect(page.locator(".sample")).toHaveCSS("font-family", serif);
  await expect(page.locator(".article-content h2").first()).toHaveCSS("font-family", serif);
  await expect(page.locator(".brand")).toHaveCSS("font-family", site);
  expect(await family(code)).toBe(mono);

  await page.reload();
  await expect(choice("serif")).toBeChecked();
  expect(await family(text)).toBe(serif);
  await open.click();
  await choice("sans").locator("..").click();
  await page.reload();
  await expect(choice("sans")).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-reader-font", "sans");
  await open.click();
  await page.locator("[data-reader-reset]").click();
  await expect(choice("standard")).toBeChecked();
  await expect(page.locator(".sample")).toHaveCSS("font-family", site);
  await page.reload();
  expect(await family(text)).toBe(site);
  expect(await family(code)).toBe(mono);
});
