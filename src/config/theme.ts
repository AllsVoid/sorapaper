import userConfig from "../../sorapaper.ts";
import { mergeConfig } from "./merge.ts";
import type { SoraPaperThemeConfig } from "@/config/types";

export const defaultThemeConfig = {
  space: {
    moments: false,
    photos: false,
    projects: false,
    collections: false,
    stats: false,
    photoDownloads: false
  },
  site: {
    name: "SoraPaper",
    description: "A soft, readable Astro theme for long-form writing.",
    url: "https://example.com",
    base: "/",
    ogImage: "/covers/sky.svg",
    defaultLocale: "zh",
  },
  author: {
    name: "Sora",
    title: "Frontend Developer & Design Lover",
    bio: "I enjoy building things for the web, beautiful interfaces and writing about the process.",
    avatar: "/avatar.svg",
    location: "Cloud garden",
    links: [
      { label: "GitHub", href: "https://github.com/" },
      { label: "X", href: "https://x.com/" },
      { label: "Email", href: "mailto:hello@example.com" },
      { label: "WeChat", href: "#wechat" }
    ]
  },
  now: {
    listening: "miwa - ヒカリヘ",
    reading: "The Design of Everyday Things",
    working: "A new project"
  },
  codeBlocks: {
    copyButton: true,
    lineNumbers: true
  },
  article: {
    license: "cc-by-4.0",
    readingPreferences: true,
    rememberProgress: true,
    lightbox: true,
    wikiLinks: true,
    linkPreview: true,
    backlinks: true
  },
  search: {
    rememberRecent: true
  },
  footer: {},
  colorSchemes: ["paper", "sakura", "moon", "ocean"]
} satisfies SoraPaperThemeConfig;

const mergedThemeConfig = mergeConfig(defaultThemeConfig, userConfig);
const colorSchemes = [...new Set(mergedThemeConfig.colorSchemes.map((scheme) => scheme.trim()).filter(Boolean))];

export const themeConfig: SoraPaperThemeConfig & { name: string; description: string } = {
  ...mergedThemeConfig,
  colorSchemes: colorSchemes.length ? colorSchemes : [defaultThemeConfig.colorSchemes[0]],
  name: mergedThemeConfig.site.name,
  description: mergedThemeConfig.site.description
};

export type ThemeConfig = typeof themeConfig;
