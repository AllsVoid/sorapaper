import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { defaultThemeConfig } from "../config/theme.ts";
import { blogSchema } from "./content-schema.ts";
import { resolveComments, type CommentService } from "./comments.ts";
import { setupComments } from "./comments-client.ts";

const defaults = defaultThemeConfig.comments;
const giscus = { repo: "owner/blog", repoId: "r", category: "Blog", categoryId: "c" };
const twikoo = { envId: "https://comments.example.org" };
const waline = { serverURL: "https://example.org/comments/" };
const path = "/docs/posts/notes/day-one/";

test("post comments can opt out but cannot enable a disabled service", () => {
  const post = { title: "One", pubDate: "2026-01-01", description: "" };
  const off = blogSchema.parse({ ...post, comments: false });
  assert.equal(resolveComments(defaults, true), undefined);
  assert.equal(resolveComments({ ...defaults, provider: "twikoo", twikoo }, off.comments), undefined);
  assert.equal(blogSchema.safeParse({ ...post, comments: "false" }).success, false);
  for (const provider of ["giscus", "twikoo", "waline"] as const) {
    const settings = { provider, giscus, twikoo, waline };
    assert.deepEqual(resolveComments(settings, blogSchema.parse(post).comments), { provider, ...settings[provider] });
  }
});

test("missing IDs, insecure endpoints and URL credentials never reach the page or warning", (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  assert.equal(resolveComments({ ...defaults, provider: "giscus" }), undefined);
  for (const endpoint of ["", "http://example.com", "javascript:alert(1)", "https://secret@example.com", "https://example.com/?secret"]) {
    assert.equal(resolveComments({ ...defaults, provider: "twikoo", twikoo: { envId: endpoint } }), undefined);
    assert.equal(resolveComments({ ...defaults, provider: "waline", waline: { serverURL: endpoint } }), undefined);
  }
  assert.ok(warn.mock.callCount());
  assert.doesNotMatch(JSON.stringify(warn.mock.calls), /secret/);
});

function browser(t: TestContext, service: CommentService, lang = "en") {
  const button = Object.assign(new EventTarget(), { dataset: { retry: "Retry" }, disabled: false, hidden: false, textContent: "Load" });
  const status = { dataset: { loading: "Loading", error: "Failed" }, textContent: "" };
  const frame = Object.assign(new EventTarget(), { contentWindow: { postMessage: t.mock.fn() } });
  const container = { id: "sorapaper-comments", replaceChildren() {}, querySelector: () => frame };
  const controls = { button, '[role="status"]': status, "#sorapaper-comments": container };
  const assets: (HTMLScriptElement & HTMLLinkElement)[] = [];
  const root = { dataset: { theme: "dark" } };
  const init = t.mock.fn();
  let changeTheme: () => void;
  Object.assign(globalThis, {
    document: {
      documentElement: root,
      createElement: () => ({ dataset: {}, remove() {} }),
      head: { append: (asset: HTMLScriptElement & HTMLLinkElement) => assets.push(asset) }
    },
    window: { twikoo: { init }, Waline: { init } },
    MutationObserver: class {
      constructor(callback: () => void) { changeTheme = callback; }
      observe() {}
    }
  });
  t.after(() => {
    for (const key of ["window", "document", "MutationObserver"]) Reflect.deleteProperty(globalThis, key);
  });
  setupComments({
    dataset: { comments: JSON.stringify(service), path }, lang,
    querySelector: (selector: keyof typeof controls) => controls[selector]
  } as unknown as HTMLElement);
  const click = () => button.dispatchEvent(new Event("click"));
  const settle = async (fail = false) => {
    const asset = assets.at(-1)!;
    if (fail) asset.onerror!(new Event("error"));
    else asset.onload!(new Event("load"));
    await new Promise(resolve => setImmediate(resolve));
  };
  return { assets, click, settle, init, button, status, frame, root, changeTheme: () => changeTheme() };
}

test("Giscus waits for a click, retries once requested and updates its theme without remounting", async (t) => {
  const page = browser(t, { provider: "giscus", ...giscus }, "zh");
  assert.equal(page.assets.length, 0);
  page.click();
  page.click();
  assert.equal(page.assets.length, 1);
  assert.equal(page.status.textContent, "Loading");
  await page.settle(true);
  assert.equal(page.status.textContent, "Failed");
  assert.equal(page.button.textContent, "Retry");
  page.click();
  await page.settle();
  assert.equal(page.button.hidden, true);
  assert.equal(page.status.textContent, "");
  assert.deepEqual(page.assets[1].dataset, { ...giscus, lang: "zh-CN", theme: "dark", mapping: "specific", term: path, strict: "1" });
  page.root.dataset.theme = "";
  page.changeTheme();
  assert.deepEqual(page.frame.contentWindow.postMessage.mock.calls[0].arguments, [
    { giscus: { setConfig: { theme: "light" } } }, "https://giscus.app"
  ]);
});

for (const envId of [twikoo.envId, "example-123"]) {
  test("Twikoo selects the matching client for " + envId, async (t) => {
    const page = browser(t, { provider: "twikoo", envId });
    page.click();
    await page.settle();
    assert.equal(page.assets[0].src.endsWith("twikoo.all.min.js"), envId === "example-123");
    assert.match(page.assets[0].integrity, /^sha384-/);
    assert.deepEqual(page.init.mock.calls[0].arguments[0], { el: "#sorapaper-comments", path, lang: "en", envId });
  });
}

test("Waline only loads its stylesheet after consent and uses the site's dark selector", async (t) => {
  const page = browser(t, { provider: "waline", ...waline });
  assert.equal(page.assets.length, 0);
  page.click();
  await page.settle();
  assert.equal(page.assets[1].rel, "stylesheet");
  await page.settle();
  assert.deepEqual(page.init.mock.calls[0].arguments[0], {
    el: "#sorapaper-comments", path, lang: "en", ...waline, dark: 'html[data-theme="dark"]', emoji: false
  });
});
