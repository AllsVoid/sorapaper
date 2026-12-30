import { z } from "astro/zod";
import { navRoutes, sidebarModules, spacePages, type SchemeColors, type SoraPaperThemeConfig } from "./types.ts";

const text = z.string().trim().min(1);
const localized = z.union([text, z.object({ zh: text, en: text })]);
const schemeName = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const colorTokens = {
  primary: "primary", secondary: "secondary", accent: "accent",
  background: "bg", backgroundSoft: "bg-soft", text: "text", muted: "muted"
} as const;
const hex = z.string().regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i).optional();
const colors = z.strictObject(Object.fromEntries(Object.keys(colorTokens).map((key) => [key, hex])));
const font = z.string().refine((list) => list.split(",").every((name) =>
  /^(["']?)[\p{L}\p{N} _.-]+\1$/u.test(name.trim())), "Expected a comma-separated list of font families");

export function isSiteLink(href: string) {
  if (/[\s\\\u0000-\u001f]/.test(href)) return false;
  return /^\/(?!\/)|^#.+|^mailto:.+@.+/i.test(href)
    || (/^https?:\/\/[^/]/i.test(href) && URL.canParse(href));
}

const presentation = z.object({
  navigation: z.array(z.union([
    z.enum([...Object.keys(navRoutes), ...spacePages]),
    z.object({ label: localized, href: z.string().refine(isSiteLink), newTab: z.boolean().optional() })
  ])),
  home: z.object({
    postsPerPage: z.number().int().positive(),
    momentsLimit: z.number().int().positive(),
    hero: z.object({ enabled: z.boolean(), artwork: z.boolean() }),
    sidebar: z.array(z.union([z.enum(sidebarModules), z.object({ title: localized, markdown: localized })]))
  }),
  colorSchemes: z.array(schemeName),
  customSchemes: z.record(schemeName, colors.extend({ dark: colors.optional() })),
  appearance: z.object({
    fonts: z.strictObject({ site: font.optional(), mono: font.optional(), sans: font.optional(), serif: font.optional() }),
    radiusScale: z.number().min(0).max(2),
    glassBlur: z.number().min(0).max(48),
    reduceMotion: z.boolean()
  })
});

type Presentation = Pick<SoraPaperThemeConfig, "navigation" | "home" | "colorSchemes" | "customSchemes" | "appearance">;

export function validatePresentation(config: Presentation) {
  const result = presentation.safeParse(config);
  if (!result.success) throw new Error("sorapaper.ts\n" + z.prettifyError(result.error));
}

function colorCss(palette: SchemeColors) {
  const tokens = Object.entries(palette).map(([key, value]) => `--${colorTokens[key as keyof SchemeColors]}:${value};`);
  if (palette.primary) tokens.push("--tag:color-mix(in srgb,var(--primary) 14%,transparent);");
  return tokens.join("");
}

// Only validated tokens from enabled schemes are emitted into the document head.
export function presentationCss({ appearance, customSchemes, colorSchemes }: Presentation) {
  const { fonts } = appearance;
  const tokens = Object.entries(fonts).flatMap(([key, value]) => value ? [`--font-${key}:${value};`] : []);
  // Older sites may have customized only their article typeface.
  if (!fonts.site && !fonts.sans && fonts.serif) tokens.push("--font-site:var(--font-serif);");
  if (appearance.radiusScale !== 1) tokens.push(`--radius-scale:${appearance.radiusScale};`);
  if (appearance.glassBlur !== 12) tokens.push(`--glass-blur:${appearance.glassBlur}px;`);
  let css = tokens.length ? `html:root{${tokens.join("")}}` : "";
  for (const name of colorSchemes) {
    if (!Object.hasOwn(customSchemes, name)) continue;
    const { dark, ...light } = customSchemes[name];
    const root = `html:root[data-scheme="${name}"]`;
    css += `${root}:not([data-theme="dark"]){${colorCss(light)}}`;
    if (dark) css += `${root}[data-theme="dark"]{${colorCss(dark)}}`;
  }
  return css;
}
