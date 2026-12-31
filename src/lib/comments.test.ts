import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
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
const tick = () => new Promise(resolve => setImmediate(resolve));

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
  const replaceChildren = t.mock.fn(() => { frame.contentWindow = { postMessage: t.mock.fn() }; });
  const append = t.mock.fn();
  const container = { id: "sorapaper-comments", append, replaceChildren, querySelector: () => frame };
  const controls = { button, '[role="status"]': status, "#sorapaper-comments": container };
  const assets: (HTMLScriptElement & HTMLLinkElement)[] = [];
  const root = { dataset: { theme: "dark" } };
  const init = t.mock.fn();
  const channel = new EventTarget();
  const remove = t.mock.fn();
  let changeTheme: () => void;
  Object.assign(globalThis, {
    document: {
      documentElement: root,
      createElement: () => ({ dataset: {}, remove }),
      head: { append: (asset: HTMLScriptElement & HTMLLinkElement) => assets.push(asset) }
    },
    window: Object.assign(channel, { twikoo: { init }, Waline: { init } }),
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
    await tick();
  };
  const message = (giscus: unknown, origin = "https://giscus.app", source: object = frame.contentWindow) => {
    channel.dispatchEvent(Object.assign(new Event("message"), { origin, source, data: { giscus } }));
  };
  return {
    assets, click, settle, init, button, status, frame, root, changeTheme: () => changeTheme(),
    message, listeners: () => getEventListeners(channel, "message").length, remove, replaceChildren, append
  };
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
  assert.deepEqual(page.assets[1].dataset, {
    ...giscus, lang: "zh-CN", theme: "dark", mapping: "specific", term: path, strict: "1", emitMetadata: "1"
  });
  const metadata = { discussion: { id: "D_test", totalCommentCount: 0 } };
  page.frame.dispatchEvent(new Event("load"));
  page.message(metadata, "https://example.org");
  page.message(metadata, "https://giscus.app", {});
  page.message({ resizeHeight: 120 });
  page.message({ discussion: {} });
  await tick();
  assert.equal(page.status.textContent, "Loading");
  assert.equal(page.button.hidden, false);
  assert.equal(page.button.disabled, true);
  page.message(metadata);
  await tick();
  assert.equal(page.listeners(), 0);
  assert.equal(page.button.hidden, true);
  assert.equal(page.status.textContent, "");
  page.root.dataset.theme = "";
  page.changeTheme();
  assert.deepEqual(page.frame.contentWindow.postMessage.mock.calls.at(-1)!.arguments, [
    { giscus: { setConfig: { theme: "light", emitMetadata: false } } }, "https://giscus.app"
  ]);
});

test("Giscus times out a silent frame and accepts a new discussion on retry", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const page = browser(t, { provider: "giscus", ...giscus });
  page.click();
  await page.settle();
  const stale = page.frame.contentWindow;
  assert.equal(page.listeners(), 1);
  t.mock.timers.tick(15000);
  await tick();
  assert.equal(page.listeners(), 0);
  assert.equal(page.remove.mock.callCount(), 1);
  assert.equal(page.replaceChildren.mock.callCount(), 1);
  assert.equal(page.status.textContent, "Failed");
  assert.equal(page.button.textContent, "Retry");
  assert.equal(page.button.disabled, false);
  page.click();
  assert.equal(page.assets.length, 1);
  assert.equal(page.append.mock.calls[0].arguments[0], page.frame);
  page.message({ error: "Service unavailable" }, "https://giscus.app", stale);
  page.root.dataset.theme = "light";
  page.message({ error: "Discussion not found" });
  await tick();
  assert.equal(page.button.hidden, true);
  assert.equal(page.status.textContent, "");
  assert.equal(page.listeners(), 0);
  assert.deepEqual(page.frame.contentWindow.postMessage.mock.calls[0].arguments, [
    { giscus: { setConfig: { theme: "light", emitMetadata: false } } }, "https://giscus.app"
  ]);
});

for (const error of ["Bad credentials", "Invalid state value", "State has expired"]) {
  test("Giscus lets the same frame recover from " + error, async (t) => {
    const page = browser(t, { provider: "giscus", ...giscus });
    page.click();
    await page.settle();
    const source = page.frame.contentWindow;
    page.message({ error });
    page.frame.dispatchEvent(new Event("load"));
    page.message({ resizeHeight: 120 });
    await tick();
    assert.equal(page.status.textContent, "Loading");
    assert.equal(page.listeners(), 1);
    assert.equal(page.replaceChildren.mock.callCount(), 0);
    assert.equal(source.postMessage.mock.callCount(), 0);
    page.message({ discussion: { id: "D_test" } }, "https://giscus.app", source);
    await tick();
    assert.equal(page.button.hidden, true);
    assert.equal(page.listeners(), 0);
    assert.equal(source.postMessage.mock.callCount(), 1);
    assert.equal(page.assets.length, 1);
  });
}

test("Giscus session recovery keeps the original timeout and permits manual retry", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const page = browser(t, { provider: "giscus", ...giscus });
  page.click();
  await page.settle();
  t.mock.timers.tick(14999);
  page.message({ error: "State has expired (user signed out)." });
  await tick();
  assert.equal(page.status.textContent, "Loading");
  t.mock.timers.tick(1);
  await tick();
  assert.equal(page.status.textContent, "Failed");
  assert.equal(page.listeners(), 0);
  assert.equal(page.button.disabled, false);
  page.click();
  assert.equal(page.assets.length, 1);
  assert.equal(page.append.mock.calls[0].arguments[0], page.frame);
  page.message({ error: "Discussion not found" });
  await tick();
  assert.equal(page.button.hidden, true);
});

test("Giscus keeps the sign-in form for anonymous 429 responses from the current frame", async (t) => {
  const page = browser(t, { provider: "giscus", ...giscus });
  page.click();
  await page.settle();
  const limited = { error: "API rate limit exceeded for owner/blog. Sign in to increase the rate limit" };
  page.message(limited, "https://example.org");
  page.message(limited, "https://giscus.app", {});
  await tick();
  assert.equal(page.status.textContent, "Loading");
  page.message(limited);
  await tick();
  assert.equal(page.replaceChildren.mock.callCount(), 0);
  assert.equal(page.button.hidden, true);
  assert.equal(page.status.textContent, "");
  assert.equal(page.listeners(), 0);
});

for (const error of ["API rate limit exceeded for owner/blog", "Service unavailable"]) {
  test("Giscus immediately offers retry on " + error, async (t) => {
    const page = browser(t, { provider: "giscus", ...giscus });
    page.click();
    await page.settle();
    page.message({ error });
    await tick();
    assert.equal(page.listeners(), 0);
    assert.equal(page.status.textContent, "Failed");
    assert.equal(page.button.disabled, false);
    assert.equal(page.button.hidden, false);
    assert.equal(page.button.textContent, "Retry");
  });
}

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
