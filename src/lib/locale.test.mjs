import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// Exercise the inline browser scripts with the values Astro injects at build time.
function runInline(file, context) {
  const source = readFileSync(new URL(`../${file}.astro`, import.meta.url), "utf8");
  const script = source.match(/<script is:inline [^>]+>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script.replace("import(pagefindScriptPath)", "pagefindModule"), { URL, CustomEvent, ...context });
}

function page({ locale = "en", stored, query = "", isArticle = false, alternatePath } = {}) {
  const schemes = ["ocean", "moon"];
  const root = { lang: locale, dataset: { locale, scheme: schemes[0] } };
  const preferences = new Map([["locale", stored], ["scheme", "sakura"]]);
  const location = { href: "https://example.org/posts/current/" + query, replace(url) { this.href = url; } };
  const buttons = new Map();
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelector(selector) {
      return {
        addEventListener: (_, click) => buttons.set(selector, click),
        getAttribute: () => alternatePath
      };
    }
  });
  const context = {
    document, schemes, alternatePath,
    window: { location, matchMedia: () => ({ matches: false }) },
    localStorage: { getItem: key => preferences.get(key), setItem: (key, value) => preferences.set(key, value) },
    history: { replaceState: (_, __, url) => location.replace(url) }
  };
  runInline("layouts/BaseLayout", { ...context, isArticle });
  runInline("components/SiteHeader", { ...context, locale, currentPath: "/posts/current/" });
  return { root, preferences, location, toggle: () => buttons.get("[data-locale-toggle]")(), scheme: () => buttons.get("[data-scheme-toggle]")() };
}

test("shared pages honor query, preference and configured defaults, and cycle only enabled schemes", () => {
  const { root, preferences, scheme } = page({ query: "?lang=invalid" });
  assert.equal(root.lang, "en");
  assert.equal(root.dataset.scheme, "ocean");
  scheme();
  assert.equal(preferences.get("scheme"), "moon");
  scheme();
  assert.equal(root.dataset.scheme, "ocean");
  assert.equal(page({ stored: "zh" }).root.lang, "zh");
  const explicit = page({ stored: "zh", query: "?lang=en&q=1#anchor" });
  assert.equal(explicit.root.lang, "en");
  explicit.toggle();
  assert.equal(explicit.location.href, "https://example.org/posts/current/?q=1#anchor");
  assert.equal(explicit.preferences.get("locale"), "zh");
});

test("direct article visits seed only missing preferences and toggles choose the translation", () => {
  const article = { isArticle: true, alternatePath: "/posts/translated/" };
  assert.equal(page(article).preferences.get("locale"), "en");
  const saved = page({ ...article, stored: "zh" });
  assert.equal(saved.root.dataset.locale, "en");
  assert.equal(saved.preferences.get("locale"), "zh");
  saved.toggle();
  assert.equal(saved.location.href, "https://example.org/posts/translated/");
  assert.equal(page({ ...article, query: "?lang=zh" }).location.href, saved.location.href);
  const missing = page({ isArticle: true });
  missing.toggle();
  assert.equal(missing.root.lang, "zh");
  assert.equal(missing.location.href, "https://example.org/posts/current/");
});

test("search drops stale results, recreates the locale index, distinguishes errors and resets on reopen", async () => {
  const root = { lang: "zh", dataset: { locale: "zh" } };
  const trigger = Object.assign(new EventTarget(), { setAttribute() {} });
  const dialog = Object.assign(new EventTarget(), { querySelector: () => trigger, showModal() { this.open = true; } });
  const input = Object.assign(new EventTarget(), { focus() {} });
  const results = { replaceChildren() {}, append(item) { this.message = item.textContent; } };
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelector: selector => ({ "[data-search-input]": input, "[data-search-results]": results, "[data-search-dialog]": dialog })[selector],
    querySelectorAll: () => [trigger],
    createElement: () => ({})
  });
  const indexes = [];
  const pending = Promise.withResolvers();
  const pagefindModule = {
    createInstance({ baseUrl }) {
      const lang = root.lang;
      indexes.push([lang, baseUrl]);
      return {
        init() {}, destroy() {},
        search(query, { filters }) {
          if (query === "fail" || filters.lang !== lang) throw new Error("Search failed");
          return lang === "zh" ? pending.promise : { results: [] };
        }
      };
    }
  };
  const copy = { zh: { empty: "输入", error: "失败" }, en: { empty: "Type", noResults: "None", error: "Error" } };
  runInline("components/SearchDialog", { document, copy, pagefindModule, siteBase: "/posts/" });
  async function fire(element, name) {
    element.dispatchEvent(new Event(name));
    await new Promise(resolve => setImmediate(resolve));
  }
  await fire(trigger, "click");
  input.value = "astro";
  await fire(input, "input");
  root.lang = root.dataset.locale = "en";
  await fire(document, "sorapaper:locale-change");
  assert.deepEqual(indexes, [["zh", "/posts/"], ["en", "/posts/"]]);
  pending.reject(new Error("Stale"));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(results.message, "None");
  input.value = "fail";
  await fire(input, "input");
  assert.equal(results.message, "Error");
  await fire(dialog, "close");
  await fire(trigger, "click");
  assert.equal(input.value, "");
  assert.equal(results.message, "Type");
});
