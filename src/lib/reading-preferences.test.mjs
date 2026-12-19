import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../components/ReadingPreferences.astro", import.meta.url), "utf8");
const script = source.match(/<script is:inline [^>]+>([\s\S]*?)<\/script>/)[1];

function mount(saved, blocked = false) {
  const attributes = new Map();
  const root = {
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
    hasAttribute: name => attributes.has(name),
    toggleAttribute(name) {
      if (attributes.delete(name)) return false;
      attributes.set(name, "");
      return true;
    }
  };
  const elements = new Map();
  function element(selector) {
    if (!elements.has(selector)) {
      elements.set(selector, Object.assign(new EventTarget(), {
        querySelector: element, focus() {}, close() {}, getBoundingClientRect: () => ({ top: 50 })
      }));
    }
    return elements.get(selector);
  }
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelector: selector => selector.startsWith("dialog[open]") ? null : element(selector)
  });
  const form = element("form");
  const choices = [
    { name: "size", value: "standard", defaultChecked: true, checked: true },
    { name: "size", value: "large", defaultChecked: false, checked: false }
  ];
  form.querySelectorAll = selector => selector === "input" ? choices : [choices.findLast(input => input.checked)];
  form.reset = () => choices.forEach(input => input.checked = input.defaultChecked);
  const localStorage = {
    getItem: () => saved,
    setItem(_, value) { saved = value; },
    removeItem() { saved = null; }
  };
  if (blocked) {
    for (const key of Object.keys(localStorage)) localStorage[key] = () => { throw new Error("blocked"); };
  }
  runInNewContext(script, { document, storageKey: "reader", localStorage });
  return {
    attributes, saved: () => saved,
    chooseLarge() { choices[1].checked = true; form.dispatchEvent(new Event("change")); },
    click: action => element(`[data-reader-${action}]`).dispatchEvent(new Event("click")),
    escape: () => document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }))
  };
}

test("reader restores only known choices, saves changes and resets to theme defaults", () => {
  const page = mount('{"size":"missing","unknown":"yes"}');
  assert.equal(page.attributes.size, 0);
  page.chooseLarge();
  assert.deepEqual(JSON.parse(page.saved()), { size: "large" });
  const next = mount(page.saved());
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
