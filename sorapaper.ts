import type { SoraPaperUserConfig } from "./src/config/types";

const config = {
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
    title: "Design Lover",
    bio: "Shark shark~",
    avatar: "/avatar.svg",
    location: "Cloud garden",
    links: [
      { label: "GitHub", href: "https://github.com/" },
      { label: "X", href: "https://x.com/" },
      { label: "Email", href: "mailto:hello@example.com" }
    ]
  },
  now: {
    listening: "miwa - ヒカリヘ",
    reading: "The Design of Everyday Things",
    working: "A new project"
  },
  // Choose "giscus", "twikoo" or "waline" and fill only that service's public settings.
  comments: {
    provider: "none",
    giscus: { repo: "", repoId: "", category: "", categoryId: "" },
    twikoo: { envId: "" }, // CloudBase environment ID or HTTPS endpoint
    waline: { serverURL: "" } // HTTPS endpoint
  },
  // Personal pages linked from About. Disable any page to omit its routes.
  space: {
    moments: true,
    photos: true,
    projects: true,
    collections: true,
    stats: true,
    photoDownloads: false
  },
  codeBlocks: {
    copyButton: true,
    lineNumbers: false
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
  footer: {
    startedAt: "2026-07-16T00:00:00+08:00",
    // Fill these after the corresponding registrations are approved.
    icp: {
      number: ""
    },
    publicSecurity: {
      number: "",
      href: "",
      icon: "/assets/beian-gongan.png"
    }
  },
  // Reorder or remove links. Optional personal pages are hidden when disabled.
  navigation: [
    "home", "archive", "tags", "about", "friends", "rss",
    // "projects", { label: { zh: "代码", en: "Code" }, href: "https://github.com/", newTab: true }
  ],
  home: {
    postsPerPage: 6,
    momentsLimit: 3,
    hero: { enabled: true, artwork: true },
    // Also accepts "tags" and { title: "Links", markdown: "[Archive](/archive/)" }.
    sidebar: ["profile", "now", "moments", "categories", "recentUpdates"]
  },
  appearance: {
    fonts: {
      site: '"HarmonyOS Sans", "HarmonyOS Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      mono: '"Maple Mono", "Maple Mono NF CN", "Maple Mono CN", "Maple Mono NF", Consolas, monospace'
    },
    radiusScale: 1,
    glassBlur: 12,
    reduceMotion: false
  },
  // Add "forest" to colorSchemes to activate it. The first scheme is the default.
  colorSchemes: ["paper", "sakura", "moon", "ocean"],
  customSchemes: {
    forest: {
      primary: "#38715c", secondary: "#74ac96", accent: "#cba56c",
      background: "#f4f8f5", backgroundSoft: "#e3f1ec",
      dark: { primary: "#95d5b2", secondary: "#81bbae", background: "#12241f", backgroundSoft: "#19372d" }
    }
  },
  ui: {
    zh: {
      space: {
        title: "个人空间",
        labels: { moments: "随想", photos: "相册", projects: "项目", collections: "书影音", stats: "写作统计" }
      },
      nav: {
        rss: "RSS",
        home: "首页",
        archive: "归档",
        tags: "标签",
        categories: "分类",
        series: "系列",
        about: "关于",
        friends: "友链"
      },
      home: {
        pinned: "置顶",
        previousPage: "上一页",
        nextPage: "下一页",
        pagination: "文章分页",
        recentUpdates: "最近更新"
      },
      pages: {
        timeline: "时间线",
        categoriesTitle: "按分类浏览文章",
        categoriesDescription: "从感兴趣的领域开始阅读。",
        categoryPost: "篇文章",
        categoryPosts: "篇文章",
        categoryEmpty: "当前语言下暂无此分类的文章。"
      },
      hero: {
        eyebrow: "",
        title: "设计并享受生活",
        description: "写下做网站时的尝试，也记下屏幕之外的日常。",
        chips: ["生活", "技术", "笔记"]
      },
      code: { source: "查看源码", copy: "复制", copyLabel: "复制代码", expand: "展开代码块", collapse: "收起代码块" },
      article: {
        copyManually: "请手动复制下方链接。",
        qrUnavailable: "二维码加载失败。请复制下方链接，或刷新页面重试。",
        translationUnavailable: "当前文章暂无对应译文，语言切换会保留在当前页面。",
        postNavigation: "相邻文章",
        relatedPosts: "相关文章",
        outgoing: "本文提及",
        incoming: "引用本文",
        revisions: "修订记录",
        previousPost: "上一篇",
        nextPost: "下一篇"
      },
      citations: { title: "参考资料", back: "返回资料 {number} 的第 {occurrence} 处引用" },
      reader: { title: "阅读设置", focus: "专注阅读", exitFocus: "退出专注" },
      progress: { resume: "继续阅读", restore: "回到上次位置" },
      lightbox: { open: "放大图片", close: "关闭图片预览" },
      search: {
        recent: "最近搜索",
        clearRecent: "清除记录",
        error: "暂时无法搜索，请稍后重试。",
        ariaClose: "关闭搜索"
      },
      mermaid: {
        dialog: "Mermaid 图表预览",
        open: "点击放大图表",
        close: "关闭图表预览"
      }
    },
    en: {
      space: {
        title: "Personal space",
        labels: { moments: "Moments", photos: "Photos", projects: "Projects", collections: "Shelf", stats: "Writing stats" }
      },
      nav: {
        rss: "RSS",
        home: "Home",
        archive: "Archive",
        tags: "Tags",
        categories: "Categories",
        series: "Series",
        about: "About",
        friends: "Friends"
      },
      home: {
        pinned: "Pinned",
        previousPage: "Previous",
        nextPage: "Next",
        pagination: "Post pages",
        recentUpdates: "Recently updated"
      },
      pages: {
        timeline: "Timeline",
        categoriesTitle: "Browse by category",
        categoriesDescription: "Explore the blog by subject.",
        categoryPost: "post",
        categoryPosts: "posts",
        categoryEmpty: "There are no posts in this category in the selected language."
      },
      hero: {
        eyebrow: "",
        title: "Design and daily life",
        description: "Notes on building for the web and life away from the screen.",
        chips: ["Life", "Technology", "Notes"]
      },
      code: { source: "View source", copy: "Copy", copyLabel: "Copy code", expand: "Expand code block", collapse: "Collapse code block" },
      article: {
        copyManually: "Copy the link below manually.",
        qrUnavailable: "QR code unavailable. Copy the link below or reload to try again.",
        translationUnavailable: "This post is not available in the other language yet. Switching language will keep you here.",
        postNavigation: "Adjacent posts",
        relatedPosts: "Related posts",
        outgoing: "Mentioned here",
        incoming: "Linked from",
        revisions: "Revision history",
        previousPost: "Previous",
        nextPost: "Next"
      },
      citations: { title: "References", back: "Back to reference {number}, occurrence {occurrence}" },
      reader: { title: "Reading settings", focus: "Focus mode", exitFocus: "Exit focus" },
      progress: { resume: "Continue reading", restore: "Resume reading" },
      lightbox: { open: "Enlarge image", close: "Close image preview" },
      search: {
        recent: "Recent searches",
        clearRecent: "Clear history",
        error: "Search is unavailable. Please try again later.",
        ariaClose: "Close search"
      },
      mermaid: {
        dialog: "Mermaid diagram preview",
        open: "Open diagram in full size",
        close: "Close diagram preview"
      }
    }
  }
} satisfies SoraPaperUserConfig;

export default config;
