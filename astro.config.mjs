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
import rehypeEncrypted from "./src/lib/markdown/rehype-encrypted.mjs";
import userConfig from "./sorapaper.ts";

const codeBlocks = {
  copyButton: userConfig.codeBlocks?.copyButton ?? true,
  lineNumbers: userConfig.codeBlocks?.lineNumbers ?? true
};

const base = normalizeBase(userConfig.site?.base);

export default defineConfig({
  site: userConfig.site?.url ?? "https://example.com",
  base,
  integrations: [mdx(), sitemap()],
  vite: {
    build: {
      chunkSizeWarningLimit: 700
    }
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkGfm, remarkDirective, remarkEncrypted, remarkCallouts, remarkMediaEmbeds, remarkMermaid],
      rehypePlugins: [rehypeKatex, [rehypeCodeBlockFrames, codeBlocks], [rehypeBasePaths, { base }], rehypeEncrypted]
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
