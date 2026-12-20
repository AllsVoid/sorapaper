# SoraPaper 写作指南

## 从草稿开始

```bash
pnpm run new post "雨天的街道" --lang zh --slug notes/rain
```

这个命令创建 `src/content/blog/notes/rain.md`。省略语言时使用站点默认语言，省略 slug 时根据标题生成文件名。命令会保留现有文件。手写文章也可以用 `.mdx`。

在文件开头补全文章信息。以下示例中，正文和图片路径可直接替换。

```markdown
---
title: "雨天的街道"
description: "用慢快门记录街灯在雨水里的倒影。"
lang: zh
translationKey: rain
slug: notes/rain
pubDate: 2026-12-19
category: 摄影
tags: [夜景, 街拍]
draft: true
---

## 雨停之前

![傍晚街头的云层](/covers/sky.svg)
```

将图片放在 `public/` 下，引用时省略 `public`。封面可写成 `cover: { src: "/covers/sky.svg", alt: "傍晚街头的云层" }`。部署在子目录时，由主题为站内资源补上前缀。

编辑完成后把 `draft` 改为 `false`。草稿不出现在公开页面、RSS 或搜索索引中。未来日期不会自动延迟发布。

## 为读者安排阅读顺序

- 每篇文章有一个 `category`，还可以有多个 `tags`。在 `/categories/` 按分类浏览，在 `/tags/` 查找具体主题。避免使用会产生同一路径的不同名字，例如 `C#` 和 `C++`。
- 连载文章使用相同的 `series`，从 `seriesOrder: 1` 开始排序。仅需突出某篇文章时，使用 `pinned: true`。
- 修改旧文后填写 `updatedDate`。更新日期晚于发布日期时，文章可以进入首页的最近更新列表。日期按 UTC 显示和归档。
- 省略 `related` 时，主题按系列、共同标签与分类推荐同语言文章。若想自己挑选，可用 `related: ["notes/rain", "notes/night"]`。填写目标文章的 slug，省略 `/posts/` 前缀、末尾斜杠和文件扩展名。最多显示三篇，`related: []` 关闭推荐。

译文使用相同的 `translationKey` 和不同的 slug。比如英文版可用 `lang: en`、`translationKey: rain` 和 `slug: notes/rain-en`。每个翻译键在同一种语言里只能发布一次。

## 链接文章与引用资料

在 Markdown 或 MDX 正文中，用 `[[zh-astro-theme-design]]` 链接已发布的文章，显示文字默认是 slug。用 `[[zh-astro-theme-design#设计原则|设计原则]]` 跳到具体章节并指定显示文字。目标必须使用准确的 slug，可以包含目录。译文有各自的 slug，链接始终指向指定版本。文章或标题锚点不存在时，构建和 `pnpm run doctor` 会报错。要原样展示双括号，可以写成行内代码或在第一个左括号前加反斜杠，如 `\[[示例]]`。

普通 Markdown 链接（如 `[主题设计](/posts/zh-astro-theme-design/)`）也会计入文章关系。文末的「本文提及」收集指向其他文章的链接，「引用本文」可以跳回来源文章的引用处。重复链接只保留第一次提及的位置和目标章节。自我链接、草稿以及代码或加密块中的链接不会出现在面板里。Wiki 链接解析和文末面板默认开启，可在 `sorapaper.ts` 中分别将 `article.wikiLinks` 和 `article.backlinks` 设为 `false`。

站内路径从站点根目录开始写，省略部署前缀。尤其是 `site.base` 为 `/posts` 时，关于页请写 `/about/`，因为 `/posts/about/` 会被当作文章链接。

在 frontmatter 中登记可选的 `references`，再用 `:cite[astro]` 引用该条资料。

```yaml
references:
  - id: astro
    title: Astro 文档
    url: https://docs.astro.build/
```

每条资料需要独立的 `id`、`title` 和 HTTP(S) 格式的 `url`，还可以填写 `author` 和 `year`。正文按首次引用顺序编号，多次引用同一资料使用同一编号。文末的参考资料附有返回正文引用位置的链接。请在加密块中使用普通文字或行内链接。

## Markdown 扩展示例

> [!TIP]
> 示例文章本身就是可运行的写作样板。复制需要的片段后，在本地预览样式。

| 需要的内容 | 示例文件 |
|---|---|
| 引语、提示、折叠、标签页、局部加密、Wiki 链接、参考资料 | [内容块](../src/content/blog/markdown-extended-preview.md) |
| 代码高亮、公式、Mermaid | [代码和公式](../src/content/blog/markdown-extended-code.md) |
| 画廊和实况照片 | [图片](../src/content/blog/markdown-extended-images.md) |
| 音乐和视频嵌入 | [媒体](../src/content/blog/markdown-extended-media.md) |

私密内容不要把口令写在文章里。构建环境可为下例设置 `SORAPAPER_ENCRYPTION_KEY_DIARY`，公开标题和提示保持简短。源文件仍包含原文，请留意仓库访问权限。

```markdown
:::encrypted[私人笔记]{key="diary"}
这里写需要解锁的内容。
:::
```

加密块必须彼此独立，不可放入 Mermaid 源码。块内使用行内链接和普通文本，避免脚注定义或全局链接定义。更多语法可查阅[开发指南](development-guide.md#6-内容模型)。

## 发布前检查

```bash
pnpm run doctor
pnpm run build
pnpm run preview
```

`pnpm run doctor` 会检查文章字段、重复网址、译文关系、站内链接、公开资源和加密配置。错误会让命令以非零状态退出。警告可逐项核对，例如模板中的示例域名与演示口令。自检不联网验证外部链接，不运行 MDX 组件，也不检查加密正文内部的链接。

打开预览页，检查两种语言的列表、译文跳转、封面和搜索结果。Pagefind 使用生产构建生成的索引。确认无误后部署 `dist/`。
