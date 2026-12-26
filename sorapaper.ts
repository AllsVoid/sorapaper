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
      { label: "Email", href: "mailto:hello@example.com" },
      { label: "WeChat", href: "#wechat" }
    ]
  },
  now: {
    listening: "miwa - ヒカリヘ",
    reading: "The Design of Everyday Things",
    working: "A new project"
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
  colorSchemes: ["paper", "sakura", "moon", "ocean"],
  ui: {
    zh: {
      space: {
        title: "个人空间",
        labels: { moments: "动态", photos: "相册", projects: "项目", collections: "书影音", stats: "写作统计" }
      },
      nav: {
        home: "首页",
        archive: "归档",
        tags: "标签",
        categories: "分类",
        series: "系列",
        about: "关于",
        friends: "友链"
      },
      home: {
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
        eyebrow: "欢迎来到我的空间",
        title: "设计并享受生活",
        description: "一个记录想法、实验和日常的小花园。",
        chips: ["生活", "技术", "笔记"]
      },
      article: {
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
        home: "Home",
        archive: "Archive",
        tags: "Tags",
        categories: "Categories",
        series: "Series",
        about: "About",
        friends: "Friends"
      },
      home: {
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
        eyebrow: "Welcome to my space",
        title: "Design and enjoy my life",
        description: "A digital garden of thoughts, experiments and little by little. ",
        chips: ["Life", "Technology", "Notes"]
      },
      article: {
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
