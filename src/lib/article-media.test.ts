import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function runComponent(name: string, document: object, extra: Record<string, unknown> = {}) {
  const context = { document, CustomEvent, HTMLElement: Element, Element, ...extra };
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
  const run = (source: string, require?: () => object) => {
    const exports = {};
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
    });
    runInNewContext(outputText, { exports, require, ...context });
    return exports;
  };
  const media = run(read("./article-media.ts"));
  const script = read(`../components/${name}.astro`).match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(script, `Missing script in ${name}.astro`);
  run(script[1], () => media);
}

class Element extends EventTarget {
  dataset: Record<string, string> = {};
  attrs = new Map<string, string>();
  focused?: boolean;
  src?: string;
  hidden?: boolean;
  textContent?: string;
  setAttribute(name: string, value: string) { this.attrs.set(name, value); }
  getAttribute(name: string) { return this.attrs.get(name); }
  hasAttribute(name: string) { return this.attrs.has(name); }
  removeAttribute(name: string) { this.attrs.delete(name); }
  getClientRects() { return [{}]; }
  focus() { this.focused = true; }
  fire(name: string, props: object = {}) { this.dispatchEvent(Object.assign(new Event(name, { cancelable: true }), props)); }
}

function image(alt: string, gallery: { querySelectorAll(): Element[] } | null = null, exclude = "") {
  return Object.assign(new Element(), {
    alt, src: `/${alt}.jpg`,
    closest(selector: string) {
      if (selector === "[data-gallery]") return gallery;
      return selector.split(", ").includes(exclude) ? this : null;
    }
  });
}

test("article and moment code controls bind once before and after an unlock", async () => {
  function block(code: string) {
    const copy = new Element();
    copy.setAttribute("data-code", code);
    const toggles: string[] = [];
    const expand = Object.assign(new Element(), {
      closest: (selector: string) => selector === "[data-code-block]"
        ? { classList: { toggle: (name: string) => toggles.push(name) } } : null
    });
    return { copy, expand, toggles };
  }
  const blocks = [block("initial")];
  const document = Object.assign(new Element(), {
    querySelector: (selector: string) => selector === "[data-encrypted-block]" ? {} : null,
    querySelectorAll: (selector: string) => blocks.map(({ copy, expand }) =>
      selector === "button[data-code-copy]" ? copy : expand)
  });
  const copied: string[] = [];
  runComponent("ArticleMedia", document, {
    navigator: { clipboard: { writeText: (code: string) => copied.push(code) } },
    window: { setTimeout() {} }
  });
  blocks[0].expand.fire("click");
  assert.deepEqual(blocks[0].toggles, ["is-expanded"]);
  blocks.push(block("unlocked"));
  for (let i = 0; i < 2; i++) document.dispatchEvent(new CustomEvent("sorapaper:content-unlocked", { detail: { root: document } }));
  for (const { copy, expand } of blocks) {
    copy.fire("click");
    expand.fire("click");
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(copy.getAttribute("data-copied"), "true");
  }
  assert.deepEqual(copied, ["initial", "unlocked"]);
  assert.deepEqual(blocks[0].toggles, ["is-expanded", "is-expanded"]);
  assert.deepEqual(blocks[1].toggles, ["is-expanded"]);
});

test("lightbox stays inactive without the dialog", () => {
  runComponent("ImageLightbox", { querySelector: () => null });
});

test("lightbox filters media, scopes navigation, updates labels and restores focus after an unlock", () => {
  const first = image("First");
  const second = image("Second");
  const gallery = image("Gallery", { querySelectorAll: (): Element[] => [gallery] });
  const linked = image("Link", null, "a");
  const live = image("Live", null, "[data-live-photo-frame]");
  const images = [first, gallery, linked, live];
  const controls = new Map<string, Element>();
  const dialog = Object.assign(new Element(), {
    open: false,
    querySelector(key: string) {
      if (!controls.has(key)) controls.set(key, new Element());
      return controls.get(key);
    },
    showModal() { this.open = true; },
    close() { this.open = false; dialog.fire("close"); }
  });
  dialog.dataset.copy = JSON.stringify({
    zh: { open: "放大图片", close: "关闭", previous: "上一张", next: "下一张" },
    en: { open: "Enlarge", close: "Close", previous: "Previous", next: "Next" }
  });
  const document = Object.assign(new Element(), {
    documentElement: { dataset: { locale: "zh" } },
    querySelector: (selector: string) => selector === "[data-image-lightbox]" ? dialog : {},
    querySelectorAll: (selector: string) => selector === ".article-content img" ? images : images.filter(i => "lightboxTrigger" in i.dataset)
  });
  runComponent("ImageLightbox", document);
  assert.deepEqual(document.querySelectorAll("[data-lightbox-trigger]"), [first, gallery]);
  assert.equal(first.getAttribute("aria-label"), "放大图片 · First");
  images.push(second);
  document.dispatchEvent(new CustomEvent("sorapaper:content-unlocked", { detail: { root: document } }));
  document.documentElement.dataset.locale = "en";
  document.fire("sorapaper:locale-change");
  assert.equal(second.getAttribute("aria-label"), "Enlarge · Second");
  second.fire("keydown", { key: "Enter" });
  assert.equal(dialog.open, true);
  assert.equal(controls.get("img")?.src, "/Second.jpg");
  dialog.fire("keydown", { key: "ArrowRight" });
  assert.equal(controls.get("img")?.src, "/First.jpg");
  controls.get("[data-close]")!.fire("click");
  assert.equal(second.focused, true);
  gallery.fire("click");
  assert.equal(controls.get("[data-next]")?.hidden, true);
});

test("Live Photos first encountered after unlock load once even when the same parent is rescanned", async () => {
  const document = Object.assign(new Element(), { querySelectorAll: () => [], querySelector: () => ({}) });
  const target = Object.assign(new Element(), { closest: () => null, dataset: { photoSrc: "/photo.jpg", videoSrc: "/video.mov" } });
  const root = Object.assign(new Element(), { querySelectorAll: () => [target] });
  const players: (Element & { photoSrc?: string; videoSrc?: string })[] = [];
  const LivePhotosKit = { Player() { const player = new Element(); players.push(player); return player; } };
  runComponent("LivePhotoLoader", document, { window: { LivePhotosKit } });
  assert.equal(players.length, 0);
  for (let i = 0; i < 2; i++) document.dispatchEvent(new CustomEvent("sorapaper:content-unlocked", { detail: { root } }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(players.length, 1);
  assert.equal(players[0].photoSrc, "/photo.jpg");
  assert.equal(players[0].videoSrc, "/video.mov");
});

test("gallery taps retain their original target, but a horizontal swipe consumes its click", () => {
  const surface = new Element();
  const counter = new Element();
  const controls = {
    "[data-gallery-previous]": new Element(),
    "[data-gallery-next]": new Element(),
    "[data-gallery-dots]": { append() {} },
    "[data-gallery-counter]": counter,
    ".gallery-viewport, .gallery-stage": surface
  };
  const items = [1, 2].map(() => Object.assign(new Element(), {
    contains: () => false, classList: { toggle() {} }, toggleAttribute() {}
  }));
  const gallery = Object.assign(new Element(), {
    querySelector: (selector: keyof typeof controls) => controls[selector],
    querySelectorAll: (selector: string) => selector === "[data-gallery-item]" ? items : [],
    classList: { add() {} }
  });
  const document = Object.assign(new Element(), {
    documentElement: { dataset: {} },
    createElement: () => Object.assign(new Element(), { classList: { toggle() {} } }),
    querySelectorAll: () => [gallery], querySelector: () => null
  });
  runComponent("GalleryLoader", document);
  const target = Object.assign(image("Linked", null, "a"), {
    captured: 0,
    setPointerCapture(id: number) { this.captured = id; }
  });
  function gesture(dx: number) {
    const down = Object.assign(new Event("pointerdown"), { button: 0, isPrimary: true, clientX: 100, clientY: 0, pointerId: 1 });
    Object.defineProperty(down, "target", { value: target });
    surface.dispatchEvent(down);
    surface.fire("pointerup", { clientX: 100 + dx, clientY: 0, pointerId: 1 });
    return surface.dispatchEvent(Object.assign(new Event("click", { cancelable: true }), { detail: 1 }));
  }
  assert.equal(gesture(-2), true);
  assert.equal(target.captured, 1);
  assert.equal(counter.textContent, "1 / 2");
  assert.equal(gesture(-70), false);
  assert.equal(counter.textContent, "2 / 2");
  assert.equal(gesture(0), true);
});
