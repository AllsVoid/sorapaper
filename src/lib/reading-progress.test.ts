import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { latestPosition, percentage, progressKey, readProgress, savePosition, writeProgress } from "./reading-progress.ts";
import { trackReading } from "./track-reading.ts";

const key = progressKey("/blog", "zh");
const path = "/blog/posts/文章/";

function browser(t: TestContext, suffix = "") {
  const data = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key)
  };
  const document = Object.assign(new EventTarget(), { readyState: "loading", hidden: false });
  const window = Object.assign(new EventTarget(), {
    localStorage, innerHeight: 500, scrollY: 0,
    location: new URL("https://example.org" + path + suffix),
    history: { replaceState(_: unknown, __: string, url: URL) { window.location = url; } },
    scrollTo({ top }: { top: number }) { window.scrollY = top; },
    setTimeout: () => 1,
    clearTimeout() {}
  });
  Object.assign(globalThis, { document, window });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  });
  const controls = { span: { textContent: "" }, "[data-restore]": new EventTarget(), "[data-dismiss]": new EventTarget() };
  const prompt = { hidden: true, dataset: { readingProgress: key, path }, querySelector: (name: keyof typeof controls) => controls[name] };
  const content = {
    bottom: 1800,
    getBoundingClientRect: () => ({ top: 400 - window.scrollY, bottom: content.bottom - window.scrollY })
  };
  const mount = () => trackReading(prompt as unknown as HTMLElement, content as unknown as HTMLElement);
  return { data, controls, prompt, content, mount, document, window };
}

test("history is scoped, bounded and deduplicated, and only published paths can be resumed", t => {
  const { data } = browser(t);
  const other = progressKey("/blog", "en");
  for (let i = 0; i < 22; i++) savePosition(key, path + i, 0.3);
  savePosition(key, path + 9, 0.8);
  assert.equal(readProgress(key).length, 20);
  assert.equal(readProgress(key).at(-1)?.path, path + 2);
  assert.deepEqual(readProgress(progressKey("", "zh")), []);
  savePosition(other, path, 0.6);
  savePosition(key, "javascript:alert(1)", 0.2);
  const published = new Map([[path + 9, "Current title"]]);
  assert.deepEqual(latestPosition(key, published), { path: path + 9, ratio: 0.8, title: "Current title" });
  assert.deepEqual(readProgress(key), [{ path: path + 9, ratio: 0.8 }]);
  writeProgress(key, []);
  assert.equal(data.has(key), false);
  assert.equal(readProgress(other)[0].ratio, 0.6);
});

test("malformed data, private storage and quota failures are harmless", t => {
  const { data, mount } = browser(t);
  data.set(key, "bad json");
  assert.deepEqual(readProgress(key), []);
  data.set(key, JSON.stringify([null, {}, { path, ratio: "0.2" }, { path, ratio: 1 }, { path, ratio: -1 }]));
  assert.deepEqual(readProgress(key), []);
  window.localStorage.setItem = () => { throw new Error("quota"); };
  savePosition(key, path, 0.4);
  Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
  mount();
  savePosition(key, path, 0.4);
  writeProgress(key, []);
  assert.deepEqual(readProgress(key), []);
});

test("opening or dismissing the prompt does not overwrite a saved reading position", t => {
  const { prompt, controls, mount } = browser(t);
  savePosition(key, path, 0.5);
  mount();
  assert.equal(prompt.hidden, false);
  assert.equal(controls.span.textContent, "50%");
  assert.equal(window.scrollY, 0);
  controls["[data-dismiss]"].dispatchEvent(new Event("click"));
  assert.ok(prompt.hidden);
  window.dispatchEvent(new Event("pagehide"));
  assert.equal(readProgress(key)[0].ratio, 0.5);
});

test("explicit restore measures the current layout and saving flushes only pending scrolls", t => {
  const { prompt, controls, content, mount, window, document } = browser(t);
  savePosition(key, path, 0.5);
  mount();
  content.bottom += 1000;
  controls["[data-restore]"].dispatchEvent(new Event("click"));
  assert.equal(window.scrollY, 1300);
  assert.ok(prompt.hidden);
  window.scrollY = 1800;
  document.dispatchEvent(new Event("scroll"));
  assert.equal(readProgress(key)[0].ratio, 0.5);
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(readProgress(key)[0].ratio, 0.75);
  window.scrollY = 2300;
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(readProgress(key), []);
  assert.equal(percentage(0.999), "99%");
});

test("home resume is one-shot, leaves unrelated query parameters and waits for layout", t => {
  const { mount, prompt } = browser(t, "?resume=1&lang=zh");
  savePosition(key, path, 0.5);
  mount();
  assert.equal(window.location.search, "?lang=zh");
  assert.ok(prompt.hidden);
  window.dispatchEvent(new Event("load"));
  assert.equal(window.scrollY, 800);
});

test("anchors take priority over resume and initial browser scrolling", t => {
  const { mount, prompt, window } = browser(t, "?resume=1#section");
  savePosition(key, path, 0.5);
  mount();
  window.scrollY = 1000;
  window.dispatchEvent(new Event("load"));
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("pagehide"));
  assert.equal(window.location.hash, "#section");
  assert.equal(window.scrollY, 1000);
  assert.ok(prompt.hidden);
  assert.equal(readProgress(key)[0].ratio, 0.5);
});

test("Tab saves pending reading before a focus jump and End still finishes the post", t => {
  const { mount, document, window } = browser(t);
  const other = { path: "/blog/posts/other/", ratio: 0.4 };
  writeProgress(key, [{ path, ratio: 0.5 }, other]);
  mount();
  window.scrollY = 1000;
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(Object.assign(new Event("keydown"), { key: "Tab" }));
  window.scrollY = 1500;
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(readProgress(key), [{ path, ratio: 0.7 }, other]);

  window.dispatchEvent(Object.assign(new Event("keydown"), { key: "End" }));
  window.scrollY = 1600;
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(readProgress(key), [other]);
});

test("clearing the language history cancels pending saves in another tab", t => {
  const { mount, prompt, window } = browser(t);
  savePosition(key, path, 0.5);
  mount();
  window.scrollY = 1000;
  document.dispatchEvent(new Event("scroll"));
  writeProgress(key, []);
  window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue: null }));
  window.dispatchEvent(new Event("pagehide"));
  assert.ok(prompt.hidden);
  assert.deepEqual(readProgress(key), []);
});

test("an article that now fits the viewport is completed when the reader scrolls to it", t => {
  const { mount, content, window } = browser(t);
  savePosition(key, path, 0.5);
  mount();
  content.bottom = 600;
  window.scrollY = 100;
  document.dispatchEvent(new Event("scroll"));
  window.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(readProgress(key), []);
});
