type Primitive = string | number | boolean | bigint | symbol | null | undefined;

export type DeepPartial<T> = T extends Primitive
  ? T
  : T extends Array<infer U>
    ? Array<DeepPartial<U>>
    : {
        [K in keyof T]?: DeepPartial<T[K]>;
      };

export type LocaleCode = "zh" | "en";
export const defaultPostsPerPage = 6;
export type Localized = string | Record<LocaleCode, string>;
export const sidebarModules = ["profile", "now", "categories", "tags", "moments", "recentUpdates"] as const;
export type SidebarItem = typeof sidebarModules[number] | { title: Localized; markdown: Localized };
export const navRoutes = {
  home: "/", archive: "/archive/", categories: "/categories/", tags: "/tags/",
  series: "/archive/#series", about: "/about/", friends: "/friends/", rss: "/rss.xml"
} as const;
export type NavigationItem = keyof typeof navRoutes | SpacePage | { label: Localized; href: string; newTab?: boolean };
export type SchemeColors = Partial<Record<"primary" | "secondary" | "accent" | "background" | "backgroundSoft" | "text" | "muted", string>>;
export const spacePages = ["moments", "photos", "projects", "collections", "stats"] as const;
export type SpacePage = typeof spacePages[number];
export type SpaceCollection = Exclude<SpacePage, "stats">;
export type ArticleLicense = "cc-by-4.0" | "cc-by-nc-4.0";

export interface LocaleUiConfig {
  comments: {
    title: string;
    privacy: string;
    load: string;
    loading: string;
    error: string;
    retry: string;
  };
  space: {
    title: string;
    labels: Record<SpacePage, string>;
    descriptions: Record<SpacePage, string>;
    empty: string;
    allPhotos: string;
    download: string;
    repository: string;
    demo: string;
    projectStatus: Record<"active" | "paused" | "archived", string>;
    kind: Record<"book" | "movie" | "music", string>;
    progress: Record<"planned" | "current" | "finished", string>;
    rating: string;
    posts: string;
    words: string;
    translations: string;
    activity: string;
    year: string;
    total: string;
    longest: string;
    monthly: string;
  };
  nav: Record<keyof typeof navRoutes, string>;
  code: { source: string; copy: string; copyLabel: string; expand: string; collapse: string };
  controls: { navigation: string; scheme: string; language: string; theme: string };
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    chips: string[];
  };
  home: {
    pinned: string;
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
    browseAllMoments: string;
    now: string;
    listening: string;
    reading: string;
    working: string;
  };
  article: {
    back: string;
    toc: string;
    copyHeading: string;
    updated: string;
    revisions: string;
    share: string;
    shareDescription: string;
    copyLink: string;
    copied: string;
    copyManually: string;
    qrUnavailable: string;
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
    outgoing: string;
    incoming: string;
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
  citations: {
    title: string;
    back: string;
  };
  reader: {
    title: string;
    close: string;
    reset: string;
    focus: string;
    exitFocus: string;
    size: string;
    spacing: string;
    width: string;
    font: string;
    background: string;
    standard: string;
    small: string;
    large: string;
    compact: string;
    relaxed: string;
    narrow: string;
    wide: string;
    serif: string;
    sans: string;
    paper: string;
    tinted: string;
  };
  progress: {
    resume: string;
    clear: string;
    restore: string;
    dismiss: string;
  };
  lightbox: {
    open: string;
    close: string;
    previous: string;
    next: string;
  };
  pages: {
    timeline: string;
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
    loading: string;
    count: string;
    more: string;
    recent: string;
    clearRecent: string;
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
  comments: {
    provider: "none" | "giscus" | "twikoo" | "waline";
    giscus: { repo: string; repoId: string; category: string; categoryId: string };
    twikoo: { envId: string };
    waline: { serverURL: string };
  };
  space: Record<SpacePage, boolean> & { photoDownloads: boolean };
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
    readingPreferences: boolean;
    rememberProgress: boolean;
    lightbox: boolean;
    wikiLinks: boolean;
    linkPreview: boolean;
    backlinks: boolean;
  };
  search: {
    rememberRecent: boolean;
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
  customSchemes: Record<string, SchemeColors & { dark?: SchemeColors }>;
  appearance: {
    fonts: { site?: string; mono?: string; sans?: string; serif?: string };
    radiusScale: number;
    glassBlur: number;
    reduceMotion: boolean;
  };
  navigation: NavigationItem[];
  home: {
    postsPerPage: number;
    momentsLimit: number;
    hero: { enabled: boolean; artwork: boolean };
    sidebar: SidebarItem[];
  };
}

export interface SoraPaperConfig extends SoraPaperThemeConfig {
  ui: UiConfig;
}

export type SoraPaperUserConfig = DeepPartial<SoraPaperConfig>;
