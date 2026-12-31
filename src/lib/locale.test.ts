import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// Exercise the inline browser scripts with the values Astro injects at build time.
function runInline(file: string, context: Record<string, unknown>) {
  const source = readFileSync(new URL(`../${file}.astro`, import.meta.url), "utf8");
  const script = source.match(/<script is:inline [^>]+>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, `Missing inline script in ${file}.astro`);
  runInNewContext(script.replace("import(pagefindScriptPath)", "pagefindModule"), { URL, CustomEvent, ...context });
}

interface PageOptions {
  locale?: string;
  stored?: string;
  query?: string;
  isArticle?: boolean;
  alternatePath?: string;
}

function page({ locale = "en", stored, query = "", isArticle = false, alternatePath }: PageOptions = {}) {
  const schemes = ["ocean", "moon"];
  const root = { lang: locale, dataset: { locale, scheme: schemes[0] } };
  const preferences = new Map([["locale", stored], ["scheme", "sakura"]]);
  const location = { href: "https://example.org/posts/current/" + query, replace(url: string) { this.href = url; } };
  const buttons = new Map<string, () => void>();
  const labels = new Map([["data-label-zh", "主导航"], ["data-label-en", "Primary navigation"]]);
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelectorAll: () => [{ getAttribute: (key: string) => labels.get(key), setAttribute: (key: string, label: string) => labels.set(key, label) }],
    querySelector(selector: string) {
      return {
        addEventListener: (_: string, click: () => void) => buttons.set(selector, click),
        getAttribute: () => alternatePath
      };
    }
  });
  const context = {
    document, schemes, alternatePath,
    window: { location, matchMedia: () => ({ matches: false }) },
    localStorage: { getItem: (key: string) => preferences.get(key), setItem: (key: string, value: string) => preferences.set(key, value) },
    history: { replaceState: (_: unknown, __: string, url: string) => location.replace(url) }
  };
  runInline("layouts/BaseLayout", { ...context, isArticle });
  runInline("components/SiteHeader", { ...context, locale, currentPath: "/posts/current/" });
  return { root, labels, preferences, location, toggle: () => buttons.get("[data-locale-toggle]")!(), scheme: () => buttons.get("[data-scheme-toggle]")!() };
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
  assert.equal(explicit.labels.get("aria-label"), "Primary navigation");
  explicit.toggle();
  assert.equal(explicit.labels.get("aria-label"), "主导航");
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

const settle = () => new Promise(resolve => setImmediate(resolve));

type MatchData = { url: string };
type SearchResponse = { results: { data(): MatchData | Promise<MatchData> }[] };

interface SearchOptions {
  search(query: string, lang: string): SearchResponse | Promise<SearchResponse>;
  siteBase?: string;
  rememberRecent?: boolean;
  storage?: Map<string, string>;
}

function searchPage({ search, siteBase = "/posts/", rememberRecent = true, storage = new Map<string, string>() }: SearchOptions) {
  const root = { lang: "zh", dataset: { locale: "zh" } };
  class Element extends EventTarget {
    children: Element[] = [];
    textContent?: string;
    href?: string;
    value?: string;
    hidden?: boolean;
    onclick!: () => Promise<void>;
    get childElementCount() { return this.children.length; }
    get firstElementChild() { return this.children[0]; }
    setAttribute(name: string, value: string) { Reflect.set(this, name, value); }
    focus() { document.activeElement = this; }
    click() { this.dispatchEvent(new Event("click")); }
    replaceChildren() { this.children = []; }
    append(...items: Element[]) { this.children.push(...items); }
  }
  const trigger = new Element();
  const controls = { input: new Element(), results: new Element(), status: new Element(), more: new Element(), clear: new Element() };
  const selectors = new Map(Object.entries(controls).map(([key, element]) => [`[data-search-${key}]`, element]));
  selectors.set("button", new Element());
  const dialog = Object.assign(new Element(), {
    open: false,
    querySelector: (selector: string) => selectors.get(selector),
    showModal() { this.open = true; },
    close() { this.open = false; dialog.dispatchEvent(new Event("close")); }
  });
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    otherDialog: false,
    activeElement: null as Element | { isContentEditable: boolean } | null,
    querySelector: (selector: string): typeof dialog | boolean => selector === "[data-search-dialog]" ? dialog : document.otherDialog,
    querySelectorAll: () => [trigger],
    createElement: () => new Element()
  });
  const indexes: [string, string][] = [];
  const pagefindModule = {
    createInstance({ baseUrl }: { baseUrl: string }) {
      const lang = root.lang;
      indexes.push([lang, baseUrl]);
      return {
        destroy() {},
        search(query: string, { filters }: { filters: { lang: string } }) {
          if (filters.lang !== lang) throw new Error("Wrong language");
          return search(query, lang);
        }
      };
    }
  };
  const localStorage = {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key)
  };
  const copy = {
    zh: { empty: "输入", error: "失败", recent: "历史", count: "{shown}/{total}", loading: "搜索中" },
    en: { empty: "Type", noResults: "None", error: "Error" }
  };
  runInline("components/SearchDialog", { document, copy, pagefindModule, siteBase, rememberRecent, localStorage });
  async function type(value: string) {
    controls.input.value = value;
    controls.input.dispatchEvent(new Event("input"));
    await settle();
  }
  function press(key: string, modifiers: KeyboardEventInit = {}) {
    const event = Object.assign(new Event("keydown", { cancelable: true }), { key, ...modifiers });
    if (document.activeElement) Object.defineProperty(event, "target", { value: document.activeElement });
    (dialog.open ? dialog : document).dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { root, document, dialog, trigger, indexes, storage, type, press, ...controls };
}

test("search drops stale results, recreates the locale index, distinguishes errors and resets on reopen", async () => {
  const pending = Promise.withResolvers<SearchResponse>();
  const { root, document, trigger, dialog, indexes, input, status, type } = searchPage({
    search(query, lang) {
      if (query === "fail") throw new Error("Search failed");
      return lang === "zh" ? pending.promise : { results: [] };
    }
  });
  trigger.click();
  await settle();
  assert.equal(indexes.length, 0);
  await type("astro");
  root.lang = root.dataset.locale = "en";
  document.dispatchEvent(new Event("sorapaper:locale-change"));
  await settle();
  assert.deepEqual(indexes, [["zh", "/posts/"], ["en", "/posts/"]]);
  pending.reject(new Error("Stale"));
  await settle();
  assert.equal(status.textContent, "None");
  await type("fail");
  assert.equal(status.textContent, "Error");
  dialog.close();
  trigger.click();
  assert.equal(input.value, "");
  assert.equal(status.textContent, "Type");
});

test("search handles shortcuts, skips other dialogs and IME, and pages through results with focus", async () => {
  const loaded: number[] = [];
  const matches = Array.from({ length: 10 }, (_, i) => ({
    data() { loaded.push(i); return { url: `/posts/${i}/` }; }
  }));
  const { document, dialog, input, more, results, status, type, press, storage } = searchPage({ search: () => ({ results: matches }) });
  document.otherDialog = true;
  assert.equal(press("k", { ctrlKey: true }), false);
  document.otherDialog = false;
  document.activeElement = { isContentEditable: true };
  assert.equal(press("k", { ctrlKey: true }), false);
  document.activeElement = null;
  assert.equal(press("K", { metaKey: true }), true);
  assert.equal(document.activeElement, input);
  await type("Astro");
  assert.equal(loaded.length, 8);
  assert.equal(status.textContent, "8/10");
  assert.equal(more.hidden, false);
  assert.equal(press("Enter", { isComposing: true }), false);
  assert.equal(storage.size, 0);
  press("ArrowDown");
  assert.equal(document.activeElement, results.firstElementChild);
  press("ArrowUp");
  assert.equal(document.activeElement, input);
  press("Enter");
  assert.equal(storage.size, 1);
  press("ArrowUp");
  assert.equal(document.activeElement, more);
  await more.onclick();
  assert.equal(loaded.length, 10);
  assert.equal(status.textContent, "10/10");
  assert.equal(more.hidden, true);
  assert.equal(document.activeElement, results.children[8]);
  assert.equal(results.children[8].href, "/posts/8/");
  press("Escape");
  assert.equal(dialog.open, false);
});

test("a stale result batch cannot replace a new search or its count", async () => {
  const pending = Promise.withResolvers<MatchData>();
  const { trigger, status, type, more, results } = searchPage({
    search: query => ({ results: Array.from({ length: query === "old" ? 9 : 1 }, (_, i) => ({
      data: () => i === 8 ? pending.promise : { url: query }
    })) })
  });
  trigger.click();
  await type("old");
  const batch = more.onclick();
  await type("new");
  pending.resolve({ url: "old" });
  await batch;
  assert.equal(status.textContent, "1/1");
  assert.equal(results.firstElementChild.href, "new");
  assert.equal(results.childElementCount, 1);
});

test("only activated searches enter a bounded, isolated and clearable history", async () => {
  const search = () => ({ results: [{ data: () => ({ url: "/posts/example/" }) }] });
  const { trigger, storage, type, results, input, root, document, status, clear } = searchPage({ search });
  trigger.click();
  for (const query of ["one", "two", "three", "four", "five", "six", "FOUR"]) {
    await type(query);
    results.firstElementChild.click();
  }
  await type("");
  assert.deepEqual(results.children.map(button => button.textContent), ["FOUR", "six", "five", "three", "two"]);
  const other = searchPage({ search, siteBase: "/", storage });
  other.trigger.click();
  assert.equal(other.results.childElementCount, 0);
  root.lang = root.dataset.locale = "en";
  document.dispatchEvent(new Event("sorapaper:locale-change"));
  assert.equal(status.textContent, "Type");
  root.lang = root.dataset.locale = "zh";
  document.dispatchEvent(new Event("sorapaper:locale-change"));
  results.firstElementChild.click();
  assert.equal(input.value, "FOUR");
  await type("");
  clear.click();
  assert.equal(storage.size, 0);
  assert.equal(status.textContent, "输入");
  assert.equal(document.activeElement, input);

  for (const rememberRecent of [true, false]) {
    let accesses = 0;
    const blocked = () => { accesses++; throw new Error("Storage blocked"); };
    const storage = Object.assign(new Map<string, string>(), { get: blocked, set: blocked });
    const page = searchPage({ search, rememberRecent, storage });
    page.trigger.click();
    await page.type("astro");
    page.results.firstElementChild.click();
    assert.equal(page.status.textContent, "1/1");
    assert.equal(accesses > 0, rememberRecent);
  }
});
