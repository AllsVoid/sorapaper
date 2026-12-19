type Primitive = string | number | boolean | bigint | symbol | null | undefined;

export type DeepPartial<T> = T extends Primitive
  ? T
  : T extends Array<infer U>
    ? Array<DeepPartial<U>>
    : {
        [K in keyof T]?: DeepPartial<T[K]>;
      };

export type LocaleCode = "zh" | "en";
export type ArticleLicense = "cc-by-4.0" | "cc-by-nc-4.0";

export interface LocaleUiConfig {
  nav: Record<"home" | "archive" | "categories" | "tags" | "series" | "about" | "friends", string>;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    chips: string[];
  };
  home: {
    latestPosts: string;
    viewAll: string;
    previousPage: string;
    nextPage: string;
    pagination: string;
    recentUpdates: string;
  };
  sidebar: {
    tags: string;
    browseAllTags: string;
    now: string;
    listening: string;
    reading: string;
    working: string;
  };
  article: {
    back: string;
    updated: string;
    share: string;
    shareDescription: string;
    copyLink: string;
    copied: string;
    nativeShare: string;
    downloadSvg: string;
    downloadPng: string;
    shareToX: string;
    shareToWeibo: string;
    shareToTelegram: string;
    wechat: string;
    wechatHint: string;
    translationUnavailable: string;
    postNavigation: string;
    relatedPosts: string;
    previousPost: string;
    nextPost: string;
    seriesLabel: string;
    seriesProgress: string;
    licenseLabel: string;
    licenseDescription: string;
    licenses: Record<ArticleLicense, string>;
    copyright: string;
    browseArchive: string;
  };
  pages: {
    archiveTitle: string;
    archiveDescription: string;
    categoriesTitle: string;
    categoriesDescription: string;
    categoryPost: string;
    categoryPosts: string;
    categoryEmpty: string;
    tagsTitle: string;
    tagsDescription: string;
    taggedDescription: string;
    seriesTitle: string;
    seriesDescription: string;
    seriesPosts: string;
    seriesEmpty: string;
    aboutTitle: string;
    friendsTitle: string;
    friendsDescription: string;
  };
  search: {
    label: string;
    placeholder: string;
    empty: string;
    noResults: string;
    error: string;
    ariaOpen: string;
    ariaClose: string;
  };
  footer: {
    builtWith: string;
    runningSince: string;
    runtimeDays: string;
    runtimeHours: string;
    runtimeMinutes: string;
    runtimeSeconds: string;
  };
  mermaid: {
    dialog: string;
    open: string;
    close: string;
  };
  readingTime: string;
}

export type UiConfig = Record<LocaleCode, LocaleUiConfig>;

export interface SoraPaperThemeConfig {
  site: {
    name: string;
    description: string;
    url: string;
    base: string;
    ogImage: string;
    defaultLocale: LocaleCode;
  };
  author: {
    name: string;
    title: string;
    bio: string;
    avatar: string;
    location: string;
    links: Array<{
      label: string;
      href: string;
      icon?: string;
    }>;
  };
  now: {
    listening: string;
    reading: string;
    working: string;
  };
  codeBlocks: {
    copyButton: boolean;
    lineNumbers: boolean;
  };
  article: {
    license: ArticleLicense;
  };
  footer: {
    startedAt?: string;
    icp?: {
      number: string;
    };
    publicSecurity?: {
      number: string;
      href: string;
      icon?: string;
    };
  };
  colorSchemes: string[];
}

export interface SoraPaperConfig extends SoraPaperThemeConfig {
  ui: UiConfig;
}

export type SoraPaperUserConfig = DeepPartial<SoraPaperConfig>;
