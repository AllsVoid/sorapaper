import type { Locale } from "@/i18n/config";
import userConfig from "../../sorapaper.ts";
import { mergeConfig } from "../config/merge.ts";
import type { UiConfig } from "@/config/types";

export const defaultUi = {
  zh: {
    comments: {
      title: "评论",
      privacy: "点击后将加载 {provider}，评论服务和资源提供方可能会收到你的 IP 地址和页面信息。",
      load: "加载评论",
      loading: "正在加载评论…",
      error: "评论加载失败，请稍后重试。",
      retry: "重新加载评论"
    },
    space: {
      title: "个人空间",
      labels: { moments: "随想", photos: "相册", projects: "项目", collections: "书影音", stats: "写作统计" },
      descriptions: {
        moments: "三两句话，记下今天的小事。",
        photos: "镜头和画笔留下的日常片段。",
        projects: "正在做的事，还有已经交付的作品。",
        collections: "读过的书、看过的电影和循环播放的音乐。",
        stats: "按发布月份回看中文文章和译文的积累。"
      },
      empty: "这里还没有公开的内容。",
      allPhotos: "全部照片",
      download: "下载原图",
      repository: "源代码",
      demo: "查看演示",
      projectStatus: { active: "进行中", paused: "暂停", archived: "已归档" },
      kind: { book: "书籍", movie: "电影", music: "音乐" },
      progress: { planned: "计划中", current: "进行中", finished: "已完成" },
      rating: "评分",
      posts: "已发布文章",
      words: "公开正文字数",
      translations: "有英文译文",
      activity: "发布记录",
      year: "年份",
      total: "合计",
      longest: "最长文章",
      monthly: "每格显示该月发布的文章数，按 UTC 统计。"
    },
    code: { source: "查看源码", copy: "复制", copyLabel: "复制代码", expand: "展开代码块", collapse: "收起代码块" },
    controls: { navigation: "主导航", scheme: "切换配色", language: "切换语言", theme: "切换明暗模式" },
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
    hero: {
      eyebrow: "",
      title: "设计并享受生活",
      description: "写下做网站时的尝试，也记下屏幕之外的日常。",
      chips: ["Astro", "前端", "笔记"]
    },
    home: {
      pinned: "置顶",
      previousPage: "上一页",
      nextPage: "下一页",
      pagination: "文章分页",
      recentUpdates: "最近更新",
      latestPosts: "最新文章",
      viewAll: "查看全部"
    },
    sidebar: {
      tags: "标签",
      browseAllTags: "浏览所有标签",
      browseAllMoments: "查看全部随想",
      now: "Now",
      listening: "正在听",
      reading: "正在读",
      working: "正在做"
    },
    article: {
      back: "返回",
      toc: "文章目录",
      copyHeading: "复制「{heading}」的链接",
      updated: "更新于",
      revisions: "修订记录",
      share: "分享",
      shareDescription: "复制链接、下载分享图，或分享到常用平台。",
      copyLink: "复制链接",
      copied: "已复制",
      copyManually: "请手动复制下方链接。",
      qrUnavailable: "二维码加载失败。请复制下方链接，或刷新页面重试。",
      nativeShare: "系统分享",
      downloadSvg: "下载 SVG",
      downloadPng: "下载 PNG",
      shareToX: "分享到 X",
      shareToWeibo: "分享到微博",
      shareToTelegram: "分享到 Telegram",
      wechat: "微信",
      wechatHint: "微信扫码打开文章后，可继续转发给朋友或朋友圈。",
      translationUnavailable: "当前文章暂无对应译文，语言切换会保留在当前页面。",
      postNavigation: "相邻文章",
      relatedPosts: "相关文章",
      outgoing: "本文提及",
      incoming: "引用本文",
      previousPost: "上一篇",
      nextPost: "下一篇",
      seriesLabel: "文章系列",
      seriesProgress: "第 {current} 篇，共 {total} 篇",
      licenseLabel: "许可协议",
      licenseDescription: "本文采用 {license} 进行许可。",
      licenses: {
        "cc-by-4.0": "知识共享署名 4.0 国际许可协议",
        "cc-by-nc-4.0": "知识共享署名—非商业性使用 4.0 国际许可协议"
      },
      copyright: "使用 SoraPaper 写作。转载时请保留原文链接。",
      browseArchive: "浏览归档"
    },
    citations: {
      title: "参考资料",
      back: "返回资料 {number} 的第 {occurrence} 处引用"
    },
    reader: {
      title: "阅读设置",
      close: "关闭阅读设置",
      reset: "恢复默认",
      focus: "专注阅读",
      exitFocus: "退出专注",
      size: "字号",
      spacing: "行距",
      width: "栏宽",
      font: "字体",
      background: "背景",
      standard: "默认",
      small: "较小",
      large: "较大",
      compact: "紧凑",
      relaxed: "宽松",
      narrow: "较窄",
      wide: "较宽",
      serif: "衬线",
      sans: "无衬线",
      paper: "素纸",
      tinted: "浅色调"
    },
    progress: {
      resume: "继续阅读",
      clear: "清除本语言的阅读记录",
      restore: "回到上次位置",
      dismiss: "关闭"
    },
    lightbox: {
      open: "放大图片",
      close: "关闭图片预览",
      previous: "上一张",
      next: "下一张"
    },
    pages: {
      categoriesTitle: "按分类浏览文章",
      categoriesDescription: "从感兴趣的领域开始阅读。",
      categoryPost: "篇文章",
      categoryPosts: "篇文章",
      categoryEmpty: "当前语言下暂无此分类的文章。",
      timeline: "时间线",
      archiveTitle: "文章归档",
      archiveDescription: "篇已发布的文章",
      tagsTitle: "按主题寻找笔记",
      tagsDescription: "标签越大，收录的文章越多。",
      taggedDescription: "",
      seriesTitle: "按系列连续阅读",
      seriesDescription: "有顺序地浏览相互关联的文章。",
      seriesPosts: "篇文章",
      seriesEmpty: "这个语言下还没有系列文章。",
      aboutTitle: "关于",
      friendsTitle: "网络花园里的邻居",
      friendsDescription: "一些值得访问的链接。"
    },
    search: {
      label: "搜索文章",
      loading: "搜索中…",
      count: "已显示 {shown} 条，共 {total} 条",
      more: "更多结果",
      recent: "最近搜索",
      clearRecent: "清除记录",
      placeholder: "Astro、设计、生活...",
      empty: "输入关键词搜索标题、摘要和正文。",
      noResults: "暂时没有匹配的文章。",
      error: "暂时无法搜索，请稍后重试。",
      ariaOpen: "搜索",
      ariaClose: "关闭搜索"
    },
    footer: {
      builtWith: "使用 Astro 构建。",
      runningSince: "本站已经运行了 {time}",
      runtimeDays: "{count} 天",
      runtimeHours: "{count} 小时",
      runtimeMinutes: "{count} 分钟",
      runtimeSeconds: "{count} 秒"
    },
    mermaid: {
      dialog: "Mermaid 图表预览",
      open: "点击放大图表",
      close: "关闭图表预览"
    },
    readingTime: "{minutes} 分钟阅读"
  },
  en: {
    comments: {
      title: "Comments",
      privacy: "Loading {provider} may share your IP address and page information with the service and its content providers.",
      load: "Load comments",
      loading: "Loading comments…",
      error: "Could not load comments. Please try again later.",
      retry: "Retry loading comments"
    },
    space: {
      title: "Personal space",
      labels: { moments: "Moments", photos: "Photos", projects: "Projects", collections: "Shelf", stats: "Writing stats" },
      descriptions: {
        moments: "Small observations from the day.",
        photos: "Everyday scenes in photographs and illustrations.",
        projects: "Things I’m building and work I’ve shipped.",
        collections: "Books, films and music I keep coming back to.",
        stats: "A look at my English posts and translations over time."
      },
      empty: "Nothing published here yet.",
      allPhotos: "All photos",
      download: "Download original",
      repository: "Source",
      demo: "View demo",
      projectStatus: { active: "Active", paused: "Paused", archived: "Archived" },
      kind: { book: "Books", movie: "Films", music: "Music" },
      progress: { planned: "Planned", current: "In progress", finished: "Finished" },
      rating: "Rating",
      posts: "Published posts",
      words: "Public words",
      translations: "Also in Chinese",
      activity: "Publishing history",
      year: "Year",
      total: "Total",
      longest: "Longest post",
      monthly: "Each cell shows the number of posts published that month in UTC."
    },
    code: { source: "View source", copy: "Copy", copyLabel: "Copy code", expand: "Expand code block", collapse: "Collapse code block" },
    controls: { navigation: "Primary navigation", scheme: "Change color scheme", language: "Switch language", theme: "Toggle theme" },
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
    hero: {
      eyebrow: "",
      title: "Design and daily life",
      description: "Notes on building for the web and life away from the screen.",
      chips: ["Astro", "Frontend", "Notes"]
    },
    home: {
      pinned: "Pinned",
      previousPage: "Previous",
      nextPage: "Next",
      pagination: "Post pages",
      recentUpdates: "Recently updated",
      latestPosts: "Latest posts",
      viewAll: "View all"
    },
    sidebar: {
      tags: "Tags",
      browseAllTags: "Browse all tags",
      browseAllMoments: "View all moments",
      now: "Now",
      listening: "Listening",
      reading: "Reading",
      working: "Working on"
    },
    article: {
      back: "Back",
      toc: "On this page",
      copyHeading: "Copy link to {heading}",
      updated: "Updated",
      revisions: "Revision history",
      share: "Share",
      shareDescription: "Copy the link, download the social image, or share to common platforms.",
      copyLink: "Copy link",
      copied: "Copied",
      copyManually: "Copy the link below manually.",
      qrUnavailable: "QR code unavailable. Copy the link below or reload to try again.",
      nativeShare: "System share",
      downloadSvg: "Download SVG",
      downloadPng: "Download PNG",
      shareToX: "Share to X",
      shareToWeibo: "Share to Weibo",
      shareToTelegram: "Share to Telegram",
      wechat: "WeChat",
      wechatHint: "Scan with WeChat to open this post, then forward it to chats or Moments.",
      translationUnavailable: "This post is not available in the other language yet. Switching language will keep you here.",
      postNavigation: "Adjacent posts",
      relatedPosts: "Related posts",
      outgoing: "Mentioned here",
      incoming: "Linked from",
      previousPost: "Previous",
      nextPost: "Next",
      seriesLabel: "Article series",
      seriesProgress: "Part {current} of {total}",
      licenseLabel: "License",
      licenseDescription: "This work is licensed under the {license}.",
      licenses: {
        "cc-by-4.0": "Creative Commons Attribution 4.0 International License",
        "cc-by-nc-4.0": "Creative Commons Attribution-NonCommercial 4.0 International License"
      },
      copyright: "Written with SoraPaper. Please keep the original link when reposting.",
      browseArchive: "Browse archive"
    },
    citations: {
      title: "References",
      back: "Back to reference {number}, occurrence {occurrence}"
    },
    reader: {
      title: "Reading settings",
      close: "Close reading settings",
      reset: "Reset",
      focus: "Focus mode",
      exitFocus: "Exit focus",
      size: "Text size",
      spacing: "Spacing",
      width: "Width",
      font: "Typeface",
      background: "Surface",
      standard: "Default",
      small: "Small",
      large: "Large",
      compact: "Tight",
      relaxed: "Loose",
      narrow: "Narrow",
      wide: "Wide",
      serif: "Serif",
      sans: "Sans serif",
      paper: "Paper",
      tinted: "Tinted"
    },
    progress: {
      resume: "Continue reading",
      clear: "Clear history for this language",
      restore: "Resume reading",
      dismiss: "Dismiss"
    },
    lightbox: {
      open: "Enlarge image",
      close: "Close image preview",
      previous: "Previous image",
      next: "Next image"
    },
    pages: {
      categoriesTitle: "Browse by category",
      categoriesDescription: "Explore the blog by subject.",
      categoryPost: "post",
      categoryPosts: "posts",
      categoryEmpty: "There are no posts in this category in the selected language.",
      timeline: "Timeline",
      archiveTitle: "Archive",
      archiveDescription: "published posts",
      tagsTitle: "Find notes by topic",
      tagsDescription: "Larger tags have more posts.",
      taggedDescription: "",
      seriesTitle: "Read in series",
      seriesDescription: "Browse connected posts in their intended order.",
      seriesPosts: "posts",
      seriesEmpty: "There are no series posts in this language yet.",
      aboutTitle: "About",
      friendsTitle: "Neighbors in the web garden",
      friendsDescription: "A small collection of links worth visiting."
    },
    search: {
      label: "Search posts",
      loading: "Searching…",
      count: "Showing {shown} of {total}",
      more: "Show more",
      recent: "Recent searches",
      clearRecent: "Clear history",
      placeholder: "Astro, design, life...",
      empty: "Type to search titles, descriptions and post content.",
      noResults: "No matching posts yet.",
      error: "Search is unavailable. Please try again later.",
      ariaOpen: "Search",
      ariaClose: "Close search"
    },
    footer: {
      builtWith: "Built with Astro.",
      runningSince: "Running for {time}",
      runtimeDays: "{count}d",
      runtimeHours: "{count}h",
      runtimeMinutes: "{count}m",
      runtimeSeconds: "{count}s"
    },
    mermaid: {
      dialog: "Mermaid diagram preview",
      open: "Open diagram in full size",
      close: "Close diagram preview"
    },
    readingTime: "{minutes} min read"
  }
} satisfies UiConfig;

export const ui = mergeConfig(defaultUi, userConfig.ui);

export function getUi(locale: Locale) {
  return ui[locale];
}

export function formatSeriesCount(locale: Locale, count: number) {
  const { seriesPosts } = getUi(locale).pages;
  const defaults = defaultUi[locale].pages;
  const unit = count === 1 && seriesPosts === defaults.seriesPosts ? defaults.categoryPost : seriesPosts;
  return `${count} ${unit}`;
}
