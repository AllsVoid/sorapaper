import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../components/ReadingPreferences.astro", import.meta.url), "utf8");
const script = source.match(/<script is:inline [^>]+>([\s\S]*?)<\/script>/)?.[1];

function mount(saved: string | null, blocked = false) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    hasAttribute: (name: string) => attributes.has(name),
    toggleAttribute(name: string) {
      if (attributes.delete(name)) return false;
      attributes.set(name, "");
      return true;
    }
  };
  const elements = new Map<string, EventTarget>();
  function element(selector: string) {
    if (!elements.has(selector)) {
      elements.set(selector, Object.assign(new EventTarget(), {
        querySelector: element, focus() {}, close() {}, getBoundingClientRect: () => ({ top: 50 })
      }));
    }
    return elements.get(selector)!;
  }
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelector: (selector: string) => selector.startsWith("dialog[open]") ? null : element(selector)
  });
  const choices = [
    { name: "size", value: "standard", defaultChecked: true, checked: true },
    { name: "size", value: "large", defaultChecked: false, checked: false }
  ];
  const form = Object.assign(element("form"), {
    querySelectorAll: (selector: string) => selector === "input" ? choices : [choices.findLast(input => input.checked)],
    reset: () => choices.forEach(input => input.checked = input.defaultChecked)
  });
  const deny = () => { throw new Error("blocked"); };
  const localStorage = blocked ? { getItem: deny, setItem: deny, removeItem: deny } : {
    getItem: () => saved,
    setItem(_: string, value: string) { saved = value; },
    removeItem() { saved = null; }
  };
  assert.ok(script, "Missing inline script in ReadingPreferences.astro");
  runInNewContext(script, { document, storageKey: "reader", localStorage });
  return {
    attributes, saved: () => saved,
    chooseLarge() { choices[1].checked = true; form.dispatchEvent(new Event("change")); },
    click: (action: string) => element(`[data-reader-${action}]`).dispatchEvent(new Event("click")),
    escape: () => document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }))
  };
}

test("reader restores only known choices, saves changes and resets to theme defaults", () => {
  const page = mount('{"size":"missing","unknown":"yes"}');
  assert.equal(page.attributes.size, 0);
  page.chooseLarge();
  const saved = page.saved();
  assert.ok(saved);
  assert.deepEqual(JSON.parse(saved), { size: "large" });
  const next = mount(saved);
  assert.equal(next.attributes.get("data-reader-size"), "large");
  next.click("reset");
  assert.equal(next.attributes.size, 0);
  assert.equal(next.saved(), null);
});

test("reading controls work with blocked storage and focus mode only lasts for this page", () => {
  const page = mount(null, true);
  page.chooseLarge();
  page.click("focus");
  assert.ok(page.attributes.has("data-focus-mode"));
  page.escape();
  assert.ok(!page.attributes.has("data-focus-mode"));
  assert.equal(page.attributes.get("data-reader-size"), "large");
  page.click("reset");
  assert.equal(page.attributes.size, 0);
});
