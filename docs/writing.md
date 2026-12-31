# SoraPaper 写作指南

[SoraPaper](../README.zh-CN.md) · [English](writing.en.md)

[创建内容](#创建内容) · [草稿](#从草稿开始) · [随想](#写随想) · [系列](#为读者安排阅读顺序) · [链接与引用](#链接文章与引用资料) · [教程排版](#步骤与文件树) · [扩展示例](#markdown-扩展示例)

## 创建内容

在站点目录运行 `pnpm new --help` 查看参数。每次创建一个文件，不覆盖已有文件。加 `--dry-run` 只预览路径和内容。

```bash
pnpm new post "雨天的街道" --mdx --slug notes/rainy-day --category 摄影 --tags "城市,雨天" --translation-key rainy-day
pnpm new moment "今天看到了彩虹" --mood 开心 --summary "雨后有彩虹"
pnpm new photo "窗外的天空" --src /covers/sky.svg --album summer --album-title 夏天
pnpm new project "手账" --description "每日记录工具" --tech "Astro,TypeScript"
pnpm new book "设计心理学" --creator "Don Norman" --status current --rating 4.5
pnpm new movie "完美的日子" --status finished
pnpm new music "晚风" --note "适合散步时听"
pnpm new friend "朋友的小站" --href https://example.org --description "旅行笔记" --dry-run
```

用 npm 时，把 `pnpm new` 换成 `npm run new --`，例如 `npm run new -- post "标题" --mdx`。在 PowerShell 里用 `npm.cmd run new -- post "标题" --mdx`，以免丢失 `--`。`pnpm run cli new` 和 `npm run cli -- new` 也接受相同参数。

- **友链创建后会在下次构建时公开。** 上面的友链示例只预览，去掉 `--dry-run` 才会写入。其他类型默认是草稿。个人空间的页面需在 [sorapaper.ts](configuration.md#个人空间) 里开启。
- `--slug` 指定文件名或子路径，省略扩展名。随想按时间命名，不接受 `--slug`。`--tags`、`--tech` 和 `--related` 分别填写标签、技术栈和关联文章，多项用英文逗号分隔。
- 文章用 `--pinned` 置顶。写连载时，用 `--series` 指定系列名，`--series-order` 和 `--series-total` 分别指定顺序和总篇数。
- 照片标题用作替代文字。`--live` 指定配对视频，`--exif` 允许读取拍摄参数。命令只创建内容文件，图片和视频需放在 `public/` 或使用外链。
- 书影音也可用 `pnpm new collection "名称" --kind book` 创建。`--kind` 可选 `book`、`movie` 或 `music`。

## 从草稿开始

```bash
pnpm run new post "雨天的街道" --lang zh --slug notes/rain
```

命令会创建 `src/content/blog/notes/rain.md`。加 `--mdx` 可创建 `.mdx` 文件。省略 `--slug` 时按标题命名，省略 `--lang` 时使用站点默认语言。手写文章请注明 `lang`，否则按英文处理。

在文件开头填写文章信息，第二个 `---` 之后写正文。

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

草稿在 `pnpm dev` 中也不可见。将 `draft` 改为 `false` 后，打开 `/posts/notes/rain/` 预览。下次构建时，文章会进入公开页面、RSS 和搜索索引。把日期设在未来不能定时发布。

## 写随想

```bash
pnpm new moment "今天终于把博客折腾好了"
```

命令将这句话写入 `src/content/moments/` 下带时间戳的 Markdown 草稿。默认使用站点语言，加 `--lang en` 可写英文随想。[开启随想](configuration.md#个人空间)并把 `draft` 改为 `false` 后，在 `/moments/` 查看。

随想有独立的时间线，不占首页文章列表的位置。手填的 `summary` 会在[首页侧栏](configuration.md#首页与导航)公开显示。省略时，侧栏从公开正文中截取最多 55 个字符，跳过加密块。

分享某条随想时，复制侧栏里该条目的链接即可。即使不带 `?lang=en`，英文随想也会自动显示，读者保存的语言偏好不变。

## 为读者安排阅读顺序

- 每篇文章有一个 `category`，还可以有多个 `tags`。省略 `category` 时归入 `Notes`，填空字符串可取消分类。在 `/categories/` 按分类浏览，在 `/tags/` 查找具体主题。避免使用会产生同一路径的不同名字，例如 `C#` 和 `C++`。
- 连载文章使用相同的 `series`，从 `seriesOrder: 1` 开始排序。若计划写四篇，可在一篇公开文章中填 `seriesTotal: 4`，写作统计就会显示已发布篇数和目标。每种语言分别设置，总数不能小于已发布篇数。仅需突出某篇文章时，使用 `pinned: true`。
- 首页默认每页 6 篇，第二页从 `/page/2/` 开始。归档默认展示时间线，`/archive/#series` 可直接打开系列视图，旧链接 `/series/` 仍可用。视图名称由 `ui.<locale>.pages.timeline` 和 `ui.<locale>.nav.series` 控制。
- 修改旧文后填写 `updatedDate`。更新日期晚于发布日期时，文章可以进入首页的最近更新列表（最多 3 篇）。日期按 UTC 显示和归档。
- 省略 `related` 时，主题按系列、共同标签与分类推荐同语言文章。若想自己挑选，可用 `related: ["notes/rain", "notes/night"]`。填写目标文章的 slug，省略 `/posts/` 前缀、末尾斜杠和文件扩展名。最多显示三篇，`related: []` 关闭推荐。

译文使用相同的 `translationKey` 和不同的 slug。比如英文版可用 `lang: en`、`translationKey: rain` 和 `slug: notes/rain-en`。每个翻译键在同一种语言里只能发布一次。

## 修订记录

在 frontmatter 中用 `revisions` 记录修订。日期格式为 `YYYY-MM-DD`，不得早于发布日期。每条说明都要填写，使用可公开的纯文本。

```yaml
revisions:
  - date: 2026-12-21
    summary: 补充雨夜拍摄参数。
  - date: 2026-12-20
    summary: 更正镜头型号。
```

修订记录默认折叠在文末，按日期倒序排列，同日记录保留原顺序。文章取最新修订日期和 `updatedDate` 中较晚的一天作为更新日期。没有修订记录时只看 `updatedDate`。首页最近更新和 Open Graph 使用更新日期，RSS 保留发布日期。

## 步骤与文件树

在 Markdown 和 MDX 中可以直接写以下两个块。方括号里的标题可省略。步骤沿用有序列表的起始编号。文件树用缩进表示层级，有子项或名称以 `/` 结尾的条目显示为目录。

```md
:::steps[预览文章]
1. 编辑 `rain.md`。
2. 运行 `pnpm dev` 查看效果。
:::

:::filetree[文件位置]
- src/
  - content/
    - blog/
      - **rain.md**
- public/
:::
```

普通图片、`:::img` 和画廊中的本地静态图片会在构建时尝试补齐宽高。外链、动态 JSX 和已有宽度或高度的图片会跳过尺寸推断。需要在 MDX 加密块里显示图片时，请使用 Markdown 图片语法。

## 链接文章与引用资料

用 `[[zh-astro-theme-design]]` 链接已发布的文章，默认显示 slug。用 `[[zh-astro-theme-design#设计原则|设计原则]]` 指向具体章节并自定义链接文字。Markdown 和 MDX 都支持这两种写法。

填写目标版本的完整 slug，包括子目录。译文各有自己的 slug。文章或章节不存在时，构建和 `pnpm run doctor` 都会报错。要原样显示双括号，用行内代码或在第一个左括号前加反斜杠，如 `\[[示例]]`。

普通 Markdown 链接（如 `[主题设计](/posts/zh-astro-theme-design/)`）也会计入文章关系。文末的「本文提及」收集指向其他文章的链接，「引用本文」可以跳回来源文章的引用处。重复链接只保留第一次提及的位置和目标章节。自我链接、草稿以及代码或加密块中的链接不会出现在面板里。Wiki 链接解析和文末面板默认开启，可在 `sorapaper.ts` 中分别将 `article.wikiLinks` 和 `article.backlinks` 设为 `false`。

悬停或用键盘聚焦链接可查看已发布目标文章的标题、摘要和发布日期。按 Esc 收起。将 `article.linkPreview` 设为 `false` 可关闭预览，文末面板不受影响。

站内路径从站点根目录开始写，省略部署前缀。尤其是 `site.base` 为 `/posts` 时，关于页请写 `/about/`，因为 `/posts/about/` 会被当作文章链接。

在 frontmatter 中登记可选的 `references`，再用 `:cite[astro]` 引用该条资料。

```yaml
references:
  - id: astro
    title: Astro 文档
    url: https://docs.astro.build/
```

每条资料需要独立的 `id`、`title` 和 HTTP(S) 格式的 `url`，还可以填写 `author` 和 `year`。正文按首次引用顺序编号，多次引用同一资料使用同一编号。文末的参考资料附有返回正文引用位置的链接。请在加密块中使用普通文字或行内链接。

## 图表

Mermaid 只在包含图表的文章中加载，图表接近视口时才渲染。渲染失败时保留源码，宽图可横向滚动或放大查看。

```md
:::mermaid[发布流程]
flowchart LR
  草稿 --> 构建 --> 发布
:::
```

## Markdown 扩展示例

> [!TIP]
> 直接从示例文章复制所需片段，用 `pnpm dev` 查看效果。

| 需要的内容 | 示例文件 |
|---|---|
| 引语、提示、折叠、标签页、局部加密、Wiki 链接、参考资料 | [内容块](../src/content/blog/markdown-extended-preview.md) |
| Shiki 代码窗口、公式、脚注、Mermaid | [代码和公式](../src/content/blog/markdown-extended-code.md) |
| 响应式图片、题注、来源、画廊和实况照片 | [图片](../src/content/blog/markdown-extended-images.md) |
| 音乐和视频嵌入 | [媒体](../src/content/blog/markdown-extended-media.md) |

轮播和堆叠画廊在脚本未加载时按顺序展示全部图片和图注。实况照片的播放器加载失败时，读者仍可看到 `src` 指定的静态封面。

网易云与 QQ 音乐会先加载曲目信息，点击播放后才请求音频。若平台限制外链或服务不可用，读者可以手动重试或通过播放器下方的链接前往原站。歌单遇到播放错误会停在当前曲目。使用 `provider="local"` 时，`lyric` 可省略，也可填写内联 LRC 文本。

Spotify、Bilibili 和 YouTube 播放器下方也会保留原站链接。指定分 P 或起播时间时，可写 `::video{src="https://www.bilibili.com/video/BV1B7411m7LV?p=2&t=90"}` 或 `::video{src="https://youtu.be/M7lc1UVf-VE?t=1m30s"}`。请确认视频包含所选分 P。

## 加密内容

旧版 MDX 用户请先阅读[升级提醒](deployment.md#安全更新)。下例从构建环境变量 `SORAPAPER_ENCRYPTION_KEY_DIARY` 读取口令。标题和提示会公开，源文件也保留原文。请限制仓库访问权限，别把私密口令写进文章。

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

请保留 `pnpm run doctor` 中的 `run`，否则会调用 pnpm 自带的诊断工具。站点自检会检查文章字段、重复网址、译文关系、站内链接、公开资源和加密配置。它不会联网验证外链、运行 MDX 组件或检查加密块里的链接。

有错误时命令以状态码 1 退出。警告不影响退出状态，示例域名和演示口令也会触发警告。

打开预览页，检查两种语言的列表、译文跳转、封面和搜索结果。Pagefind 使用生产构建生成的索引。分享面板支持复制链接、系统分享、下载 SVG 和 PNG 格式的 Open Graph 卡片，以及微信二维码。确认无误后[部署 `dist/`](deployment.md#部署)。
