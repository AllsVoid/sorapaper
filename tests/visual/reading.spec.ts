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
