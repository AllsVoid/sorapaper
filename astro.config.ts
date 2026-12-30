import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import rehypeKatex from "rehype-katex";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import sitemap from "@astrojs/sitemap";
import githubLight from "shiki/themes/github-light.mjs";
import { normalizeBase } from "./src/lib/base-path.ts";
import { devPagefind } from "./src/lib/dev-pagefind.ts";
import { createShikiCodeBlockTransformer, rehypeCodeBlockFrames } from "./src/lib/markdown/code-blocks.ts";
import remarkCallouts from "./src/lib/markdown/remark-callouts.ts";
import remarkEncrypted from "./src/lib/markdown/remark-encrypted.ts";
import remarkMermaid from "./src/lib/markdown/remark-mermaid.ts";
import remarkMediaEmbeds from "./src/lib/markdown/remark-media-embeds.ts";
import rehypeBasePaths from "./src/lib/markdown/rehype-base-paths.ts";
import rehypeImageDimensions from "./src/lib/markdown/rehype-image-dimensions.ts";
import rehypeEncrypted from "./src/lib/markdown/rehype-encrypted.ts";
import remarkWikiLinks from "./src/lib/markdown/remark-wiki-links.ts";
import remarkCitations from "./src/lib/markdown/remark-citations.ts";
import rehypeMomentReferences from "./src/lib/markdown/rehype-moment-references.ts";
import rehypePostLinks from "./src/lib/markdown/rehype-post-links.ts";
import rehypeWordCount, { rehypeMomentSummary } from "./src/lib/markdown/rehype-word-count.ts";
import { themeConfig } from "./src/config/theme.ts";
import { ui } from "./src/i18n/ui.ts";

const { codeBlocks, article, site } = themeConfig;
const base = normalizeBase(site.base);
const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
const legacySeriesIndex = `${base === "/" ? "" : base}/series/`;
const labels = { zh: ui.zh.citations, en: ui.en.citations };

const processor = unified({
  remarkPlugins: [
    remarkMath, remarkGfm, remarkDirective, remarkEncrypted, remarkCallouts, remarkMediaEmbeds, remarkMermaid,
    ...(article.wikiLinks ? [remarkWikiLinks] : []),
    [remarkCitations, { labels, momentLocale: site.defaultLocale }]
  ],
  rehypePlugins: [
    rehypeKatex,
    [rehypeCodeBlockFrames, { ...codeBlocks, momentLocale: site.defaultLocale }],
    [rehypeBasePaths, { base, publicDir }],
    [rehypeImageDimensions, { base, publicDir }],
    rehypeMomentReferences, rehypeEncrypted,
    ...(themeConfig.space.moments && themeConfig.home.sidebar.includes("moments") ? [rehypeMomentSummary] : []),
    ...(themeConfig.space.stats ? [rehypeWordCount] : []),
    [rehypePostLinks, { base, backlinks: article.backlinks, linkPreview: article.linkPreview }]
  ]
});

export const markdownOptions = processor.options;

export const codeThemes = {
  light: {
    ...githubLight,
    // Keep keywords and additions readable on highlighted and inserted lines.
    colorReplacements: { "#d73a49": "#bd293e", "#22863a": "#1a7330" }
  },
  dark: "github-dark"
} as const;

export default defineConfig({
  site: site.url,
  base,
  integrations: [mdx(), devPagefind(base), sitemap({ filter: (page) => new URL(page).pathname !== legacySeriesIndex })],
  vite: {
    build: {
      chunkSizeWarningLimit: 700
    }
  },
  markdown: {
    processor,
    shikiConfig: {
      themes: codeThemes,
      defaultColor: false,
      transformers: [createShikiCodeBlockTransformer(codeBlocks)]
    }
  }
});
