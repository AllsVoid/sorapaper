import assert from "node:assert/strict";
import test from "node:test";
import { mergeConfig } from "../config/merge.ts";
import { presentationCss, validatePresentation } from "../config/presentation.ts";
import { defaultThemeConfig } from "../config/theme.ts";
import { defaultUi } from "../i18n/ui.ts";
import { getNavigation } from "./navigation.ts";
import { renderSidebarCard } from "./sidebar-card.ts";

test("a partial home configuration keeps existing defaults and can remove whole sections", () => {
  const config = mergeConfig(defaultThemeConfig, { home: { sidebar: [], hero: { artwork: false } }, navigation: [] });
  validatePresentation(config);
  assert.deepEqual(config.home, { postsPerPage: 6, momentsLimit: 3, hero: { enabled: true, artwork: false }, sidebar: [] });
  assert.deepEqual(getNavigation(config.navigation, config.space, defaultUi), []);
  assert.equal(presentationCss(defaultThemeConfig), "");
  assert.deepEqual(getNavigation(defaultThemeConfig.navigation, config.space, defaultUi).map(link => link.href),
    ["/", "/archive/", "/tags/", "/about/", "/friends/", "/rss.xml"]);
});

test("the lighter default blur still honors explicit legacy and zero values", () => {
  assert.equal(defaultThemeConfig.appearance.glassBlur, 12);
  for (const glassBlur of [0, 18]) {
    const config = mergeConfig(defaultThemeConfig, { appearance: { glassBlur } });
    assert.ok(presentationCss(config).includes(`--glass-blur:${glassBlur}px`));
  }
});

test("navigation preserves order, localized labels and enabled personal pages", () => {
  const links = getNavigation([
    "projects", "photos", "series", { label: { zh: "代码", en: "Code" }, href: "https://example.org", newTab: true },
    { label: "About", href: "/about/#me" }
  ], { ...defaultThemeConfig.space, projects: true }, defaultUi);
  assert.deepEqual(links.map(link => link.href), ["/projects/", "/archive/#series", "https://example.org", "/about/#me"]);
  assert.deepEqual(links.map(link => link.zh), ["项目", "系列", "代码", "About"]);
  assert.equal(links[2].newTab, true);
  assert.equal(links[2].en, "Code");
});

test("only enabled palettes produce CSS, with distinct light and dark tokens", () => {
  const config = mergeConfig(defaultThemeConfig, {
    colorSchemes: ["test"],
    customSchemes: { test: { primary: "#369", dark: { background: "#123456" } }, unused: { primary: "#abc" } },
    appearance: { fonts: { serif: '"宋体", Georgia, serif' }, radiusScale: 0, glassBlur: 7 }
  });
  validatePresentation(config);
  const css = presentationCss(config);
  assert.ok(css.includes('--font-serif:"宋体", Georgia, serif;'));
  assert.ok(css.includes("--radius-scale:0;--glass-blur:7px;"));
  assert.ok(css.includes('[data-scheme="test"]:not([data-theme="dark"]){--primary:#369;'));
  assert.ok(css.includes('[data-scheme="test"][data-theme="dark"]{--bg:#123456;}'));
  assert.doesNotMatch(css, /unused|abc/);
});

test("site and code fonts are independent and older font choices remain available", () => {
  function css(fonts: Record<string, string>) {
    const config = mergeConfig(defaultThemeConfig, { appearance: { fonts } });
    validatePresentation(config);
    return presentationCss(config);
  }

  const configured = css({ site: '"思源黑体", sans-serif', mono: "Consolas, monospace", serif: "Georgia" });
  assert.ok(configured.includes('--font-site:"思源黑体", sans-serif;'));
  assert.ok(configured.includes("--font-mono:Consolas, monospace;"));
  assert.ok(configured.includes("--font-serif:Georgia;"));
  assert.doesNotMatch(configured, /--font-site:var/);
  assert.match(css({ serif: "Georgia" }), /--font-site:var\(--font-serif\)/);
  assert.doesNotMatch(css({ sans: "Arial", serif: "Georgia" }), /--font-site:/);
  assert.equal(css({ mono: "monospace" }), "html:root{--font-mono:monospace;}");
});

test("validate settings before rendering CSS, navigation or static page ranges", () => {
  for (const input of [
    ...[0, -1, 2.5, Infinity].map(postsPerPage => ({ home: { postsPerPage } })),
    ...[0, -1, 2.5, Infinity].map(momentsLimit => ({ home: { momentsLimit } })),
    { home: { sidebar: ["unknown"] } }, { home: { sidebar: [{ title: "empty" }] } },
    { navigation: ["unknown"] }, { navigation: [{ label: { zh: "单语" }, href: "/" }] },
    ...["javascript:alert(1)", "//example.com", "/\\host", "relative", "https:foo"].map(href => ({ navigation: [{ label: "Link", href }] })),
    { customSchemes: { bad: { primary: "red; color:green" } } },
    { customSchemes: { bad: { dark: { text: "</style>" } } } },
    { customSchemes: { bad: { unknown: "#ccc" } } },
    { appearance: { fonts: { site: "Arial; color: red" } } }, { appearance: { fonts: { site: " " } } },
    { colorSchemes: ['bad"]{}'] }, { appearance: { fonts: { sans: "x;}</style>" } } }
  ]) assert.throws(() => validatePresentation(mergeConfig(defaultThemeConfig, input)), /sorapaper.ts/);
});

test("sidebar Markdown supports localized prose and prefixes site routes exactly once", async t => {
  const { code, links } = await renderSidebarCard("**Hi** [Archive](/archive/#series) [Web](https://example.org) <script>noop</script>", "/archive");
  assert.deepEqual(links, ["/archive/#series", "https://example.org"]);
  assert.match(code, /<strong>Hi<\/strong>/);
  assert.ok(code.includes('href="/archive/archive/#series"'));
  assert.doesNotMatch(code, /<script>/);
  t.mock.method(console, "error", () => {});
  await assert.rejects(renderSidebarCard("[Bad](javascript:alert)", "/"), /Invalid link/);
  await assert.rejects(renderSidebarCard("![Image](/file.png)", "/"), /Unsupported Markdown/);
});
