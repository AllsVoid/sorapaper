import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import rehypeKatex from "rehype-katex";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import sitemap from "@astrojs/sitemap";
import { normalizeBase } from "./src/lib/base-path.mjs";
import { createShikiCodeBlockTransformer, rehypeCodeBlockFrames } from "./src/lib/markdown/code-blocks.mjs";
import remarkCallouts from "./src/lib/markdown/remark-callouts.mjs";
import remarkEncrypted from "./src/lib/markdown/remark-encrypted.mjs";
import remarkMermaid from "./src/lib/markdown/remark-mermaid.mjs";
import remarkMediaEmbeds from "./src/lib/markdown/remark-media-embeds.mjs";
import rehypeBasePaths from "./src/lib/markdown/rehype-base-paths.mjs";
import rehypeImageDimensions from "./src/lib/markdown/rehype-image-dimensions.mjs";
import rehypeEncrypted from "./src/lib/markdown/rehype-encrypted.mjs";
import remarkWikiLinks from "./src/lib/markdown/remark-wiki-links.mjs";
import remarkCitations from "./src/lib/markdown/remark-citations.mjs";
import rehypePostLinks from "./src/lib/markdown/rehype-post-links.mjs";
import { themeConfig } from "./src/config/theme.ts";
import { ui } from "./src/i18n/ui.ts";

const { codeBlocks, article, site } = themeConfig;
const base = normalizeBase(site.base);
const legacySeriesIndex = `${base === "/" ? "" : base}/series/`;
const labels = { zh: ui.zh.citations, en: ui.en.citations };

export default defineConfig({
  site: site.url,
  base,
  integrations: [mdx(), sitemap({ filter: (page) => new URL(page).pathname !== legacySeriesIndex })],
  vite: {
    build: {
      chunkSizeWarningLimit: 700
    }
  },
  markdown: {
    processor: unified({
      remarkPlugins: [
        remarkMath, remarkGfm, remarkDirective, remarkEncrypted, remarkCallouts, remarkMediaEmbeds, remarkMermaid,
        ...(article.wikiLinks ? [remarkWikiLinks] : []),
        [remarkCitations, { labels }]
      ],
      rehypePlugins: [
        rehypeKatex, [rehypeCodeBlockFrames, codeBlocks], [rehypeBasePaths, { base }],
        [rehypeImageDimensions, { base, publicDir: fileURLToPath(new URL("./public/", import.meta.url)) }],
        rehypeEncrypted,
        [rehypePostLinks, { base, backlinks: article.backlinks, linkPreview: article.linkPreview }]
      ]
    }),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark"
      },
      defaultColor: false,
      transformers: [createShikiCodeBlockTransformer(codeBlocks)]
    }
  }
});
