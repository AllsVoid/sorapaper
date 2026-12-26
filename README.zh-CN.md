# SoraPaper

> 面向个人写作的、安静且内容优先的 Astro 博客主题。

[English](README.md) · [提交 Bug](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [功能建议](https://github.com/AllsVoid/sorapaper/issues/new/choose)

## 主题预览

![SoraPaper 主题预览](public/theme-preview.jpg)

仓库内置了一套可直接编辑的完整预览站点。启动后访问 <http://localhost:4321>：

```bash
pnpm install
pnpm dev
```

可以浏览以下示例：

- 首页、归档（时间线和系列）、标签、友链和关于页面。
- 内容块与交互示例：`/posts/markdown-extended-preview/`。
- 代码、公式和 Mermaid 示例：`/posts/markdown-extended-code/`。
- 图片、实况图片与画廊示例：`/posts/markdown-extended-images/`。
- 音乐与视频示例：`/posts/markdown-extended-media/`。

## 特性

- **静态优先。** 基于 Astro 与 Content Collections，内置 RSS、站点地图和 Pagefind 本地搜索。
- **集中配置。** 在 `sorapaper.ts` 中设置站点信息、个人资料、配色、导航和多语言文案。
- **动态分享图片。** 每篇文章可生成 SVG、PNG Open Graph 卡片；分享面板支持复制链接、系统分享、下载卡片和微信二维码兜底。
- **丰富的写作能力。** 类型化 frontmatter、Shiki 代码窗口、公式、脚注、提示块、标签页、折叠块、加密内容、画廊、音乐与视频。
- **按需 Mermaid。** 仅含图表的文章才加载 Mermaid，并在图表接近视口时渲染；保留源码 fallback，移动端可横向查看，且支持无障碍的放大预览。
- **更自然的图片体验。** 图片支持题注、来源、链接和响应式布局；画廊与 Apple Live Photo 均为渐进增强。
- **面向读者。** 明暗模式、四套配色、中英文界面、干净路由、无障碍控件和响应式布局。

## 快速开始

需要 Node.js 22.12+ 与 pnpm 11+。

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

该命令会创建一个可独立编辑的完整站点，并非将主题添加为运行时依赖。若要直接参与主题开发，也可以克隆仓库后执行相同的安装和开发命令。

打开 <http://localhost:4321> 后，优先修改：

- `sorapaper.ts`：全站配置。
- `src/content/blog/`：Markdown 与 MDX 文章。
- `public/`：图片、媒体等静态资源。

共享页面使用 `site.defaultLocale` 作为初始语言，直达文章时使用文章语言。用 `colorSchemes` 设置配色切换顺序，只保留一种配色可隐藏切换按钮。搜索加载失败和关闭按钮文案可在 `ui.zh.search` 与 `ui.en.search` 中分别设置 `error` 和 `ariaClose`。

部署前运行：

```bash
pnpm run check
pnpm run test
pnpm run build
```

## 首页与导航

在 `sorapaper.ts` 中调整以下顶层配置。对象按字段合并，数组整组替换。省略这些字段时，旧站继续使用原来的导航、首屏和每页 6 篇的布局。

```ts
home: {
  postsPerPage: 8,
  hero: { enabled: true, artwork: false },
  sidebar: [
    "profile", "moments", "tags", "recentUpdates",
    { title: { zh: "精选", en: "Picks" }, markdown: "[系列 · Series](/archive/#series)" }
  ]
},
navigation: [
  "home", "archive", "categories", "projects", "about", "rss",
  { label: { zh: "代码", en: "Code" }, href: "https://github.com/", newTab: true }
],
```

- `postsPerPage` 必须是正整数。修改后重新构建并完整部署，清理不再使用的旧分页。设 `hero.enabled: false` 可直接显示文章列表，`artwork: false` 只隐藏装饰图。
- `sidebar` 按数组顺序排列。默认是 `profile`、`now`、`categories`、`recentUpdates`。还可加入热门标签 `tags` 和动态 `moments`。动态需要开启 `space.moments`。动态和最近更新只在第一页显示，各最多三条。空模块自动省略，`[]` 使用单栏。
- 卡片的 `title` 和 `markdown` 均接受字符串或 `{ zh, en }`。正文支持段落、列表、强调、行内代码和链接。原始 HTML 不生效，图片、标题、代码块等复杂内容请写进文章。
- 导航可用 `home`、`archive`、`categories`、`tags`、`series`、`about`、`friends`、`rss` 和个人空间页面名。系列指向归档内的系列视图。未开启的个人页面会自动隐藏。`navigation: []` 保留站名与操作按钮。自定义链接的 `label` 支持双语，`href` 支持站内根路径、锚点、HTTP(S) 或邮件地址。站内路径从 `/` 开始，省略部署前缀。

## 自定义外观

示例配置提供了 `forest` 配色。将 `colorSchemes` 改为 `["forest", "paper"]` 即可启用并设为首选。只保留一个名称可隐藏配色按钮。也可以在 `customSchemes` 中定义自己的配色。

```ts
customSchemes: {
  moss: {
    primary: "#38715c", background: "#f4f8f5", backgroundSoft: "#e3f1ec",
    dark: { primary: "#95d5b2", background: "#12241f", backgroundSoft: "#19372d" }
  }
},
colorSchemes: ["moss", "paper"],
appearance: {
  fonts: { serif: '"Noto Serif SC", Georgia, serif' },
  radiusScale: 0.8, glassBlur: 12, reduceMotion: true
},
```

配色名称使用字母、数字、下划线或连字符。亮色和 `dark` 分别支持 `primary`、`secondary`、`accent`、`background`、`backgroundSoft`、`text`、`muted`，颜色写成 `#RGB` 或 `#RRGGBB`。未指定的颜色沿用当前明暗模式的基础值。发布前检查两种模式下的文字对比度。字体可设 `sans`、`serif` 和 `mono`，不自动下载字体。圆角倍率范围为 0–2，玻璃模糊为 0–48 像素。系统的减少动态效果偏好始终有效。

## 文章评论

默认 `comments.provider` 为 `"none"`。在 `sorapaper.ts` 中选择一个服务，只填写它的公开参数。服务端需自行配置。

```ts
comments: {
  provider: "giscus",
  giscus: { repo: "owner/repo", repoId: "REPO_ID", category: "Announcements", categoryId: "CATEGORY_ID" }
},
```

- Giscus 的仓库和分类 ID 可从 [Giscus 配置页](https://giscus.app/zh-CN) 获取。
- Twikoo 使用 `provider: "twikoo"` 和 `twikoo: { envId: "https://comments.example.org" }`，也支持云开发环境 ID。
- Waline 使用 `provider: "waline"` 和 `waline: { serverURL: "https://comments.example.org" }`。

读者点击后才加载第三方资源，失败时可以重试。评论按包含部署前缀的文章路径区分，译文使用各自的讨论。路径改变后，旧评论可能需要在服务端迁移。不要填写令牌或密码。第三方脚本运行在文章页内，可以访问已解锁的内容。敏感文章请在 frontmatter 写 `comments: false`。

## 阅读与搜索

v1.2 默认启用以下功能。旧配置可以直接使用。要关闭某项功能，在 `sorapaper.ts` 的对应对象里将它改为 `false`。

| 配置项 | 读者可用的操作 |
| --- | --- |
| `article.readingPreferences` | 从文章标题下的「阅读设置」调整字号、行距、栏宽、字体和背景，预览摘要或恢复默认。专注阅读会收起站点导航、系列和目录，按 Esc 或点「退出专注」即可恢复。 |
| `article.rememberProgress` | 首页可继续最近一篇未读完的文章，也可清除当前语言的记录。直接打开文章时可选择回到上次位置，带章节锚点的链接优先定位到该章节。 |
| `article.lightbox` | 点击普通图片或画廊图片，或聚焦后按 Enter、空格放大。左右滑动、按方向键或使用按钮切图，按 Esc 关闭。链接图片和实况照片保留原有交互。 |
| `search.rememberRecent` | 打开搜索结果时记录关键词，搜索框为空时可复用或清除最近 5 条。关闭记录后仍可正常搜索。 |

按 Ctrl + K（macOS 为 ⌘ + K）打开搜索。上下键移动焦点，Enter 打开结果，Esc 关闭。每次显示 8 条，可加载更多。用 `pnpm run build` 和 `pnpm preview` 验证搜索索引。

设置只保存在当前浏览器，专注模式只对当前页面生效。不同部署路径分别存储，阅读进度和搜索记录还按语言区分。每种语言最多保留 20 篇文章的路径和正文阅读比例，读到底会移除该篇。排版或内容变化可能使恢复位置略有偏差。浏览器阻止存储时仍可临时调整排版和搜索。

## 个人空间

从「关于」页进入。示例站点开启了全部五个模块。旧配置没有 `space` 时默认全部关闭。若只想展示相册和统计，把 `sorapaper.ts` 顶层的 `space` 换成下面这行。

```ts
space: { photos: true, stats: true, photoDownloads: false },
```

在 `src/content/` 对应目录中复制示例，每条记录一个 `.md` 文件。设为 `draft: true` 可隐藏未完成的记录。只有动态需要写 Markdown 正文。名称、图片说明、简介等可写成字符串或 `{ zh: 天空, en: Sky }`。界面文案在 `ui.zh.space` 和 `ui.en.space` 中调整。发布前运行 `pnpm run doctor`。

| 页面 | 目录 | 填写方式 |
| --- | --- | --- |
| 动态 `/moments/` | `moments/` | 必填 `date`。可选 `lang`、`mood`、`tags` 和首页公开摘要 `summary`。语言默认跟随站点设置。侧栏没有摘要时显示心情、标签或日期。 |
| 相册 `/photos/` | `photos/` | 必填 `src`、`alt` 和 `date`。填写 `album: autumn` 会生成 `/photos/autumn/`，可用 `albumTitle` 命名。实况照片用 `live` 指定配对视频。 |
| 项目 `/projects/` | `projects/` | 必填 `name` 和 `description`。可选 `status`（active、paused、archived）、`order`（升序）、`tech`、`cover`、`repository`、`demo` 和 `related`。 |
| 书影音 `/collections/` | `collections/` | 必填 `name` 和 `kind`（book、movie、music）。可选 `creator`、`status`（planned、current、finished）、`rating`（0–5 分）、`date`、`note`、`cover`、`href` 和 `related`。 |
| 写作统计 `/stats/` | 从文章生成 | 按界面语言展示每月发布量、公开字数、翻译覆盖率、标签、分类、系列进度和最近更新。月份按 UTC 划分。 |

本地资源填写以 `/` 开头的站内路径。单张本地照片设置 `exif: true` 后，构建时会尝试从文件头提取相机、镜头和曝光参数，手填的 `camera`、`lens`、`exposure` 优先。页面不会展示 GPS 信息。**`public/` 中的文件会原样公开**，即使标记为草稿或关闭原图下载入口，也请在上传前自行移除敏感元数据。

项目和书影音可以用 `related: [astro-theme-design]` 关联文章，主题会按 `translationKey` 查找当前语言的公开译文。每个语言的系列任选一篇填写 `seriesTotal: 4` 即可显示进度，省略时只展示已发布篇数。公开字数在加密处理后估算，汉字按单字计，其他连续字母或数字计为一词，排除代码、图表和加密块。RSS 和搜索仍只收录博客文章。

## 写一篇文章

运行以下命令可创建草稿。省略 `--lang` 时采用站点默认语言，省略 `--slug` 时根据标题生成路径。命令不会覆盖已有文章。

```bash
pnpm run new post "一则安静的笔记" --lang zh --slug notes/quiet
pnpm run doctor
```

编辑 `src/content/blog/notes/quiet.md`，补全摘要和正文，发布前将 `draft` 改成 `false`。项目检查命令要保留 `run`，以免调用 pnpm 自带的环境诊断。

在 `src/content/blog/` 创建 Markdown 文件，最小 frontmatter 如下：

```yaml
---
title: "一则安静的笔记"
lang: zh
description: "给读者和搜索引擎的简短说明。"
pubDate: 2026-07-17
category: "生活"
tags: ["写作"]
---
```

建议每篇文章都写明 `lang`。为兼容旧文章，省略时仍按英文处理。日期显示和归档统一使用 UTC。同一 `translationKey` 每种语言只能发布一篇。不同标签或系列生成相同网址时，构建会提示需要改名的文章。

加密块不能嵌套。请把私密脚注改为块内普通文本，把引用式链接改成行内链接。脚注定义和链接定义具有全局作用域，放在加密块内会导致构建失败。

### 组织文章

- 归档默认显示时间线，分享 `/archive/#series` 可直接打开系列视图。旧链接 `/series/` 仍可用。用 `series` 将文章归入同一系列，用 `seriesOrder` 指定阅读顺序。两个视图的名称可在 `ui.<locale>.pages.timeline` 和 `ui.<locale>.nav.series` 中修改。
- 首页默认每页 6 篇，后续页面从 `/page/2/` 开始。首页的「最近更新」最多显示 3 篇 `updatedDate` 晚于 `pubDate` 的文章。
- 从首页侧栏或归档进入 `/categories/` 浏览分类。省略 `category` 会归入 `Notes`，空字符串表示不参加分类。
- 文末自动推荐至多 3 篇同语言文章，参考系列、标签和分类。也可以用 `related: ["markdown-extended-code", "markdown-extended-images"]` 按文章 slug 指定顺序，或用 `related: []` 关闭推荐。

### 链接文章与引用资料

在 Markdown 或 MDX 正文中，用 `[[markdown-extended-code]]` 按 slug 链接已发布的文章，或用 `[[目录/slug#锚点-id|自定义文字]]` 链接指定章节。Wiki 链接找不到目标文章或章节时，构建和 `pnpm run doctor` 会报错。

Wiki 链接和指向已发布文章的普通 Markdown 链接会出现在文末的「本文提及」与「引用本文」中。反向链接可以跳回来源文章的引用位置。Wiki 链接解析和文章关系面板默认开启，可在 `sorapaper.ts` 中将 `article.wikiLinks` 或 `article.backlinks` 设为 `false`，分别关闭对应功能。

将鼠标悬停在正文的文章链接上，或用键盘聚焦链接，即可预览标题、摘要和发布日期。按 Esc 关闭，触屏轻点直接跳转。在 `sorapaper.ts` 中将 `article.linkPreview` 设为 `false` 可单独关闭预览。

在 frontmatter 的 `references` 中登记资料，在正文用 `:cite[资料-id]` 引用。引用按首次出现顺序编号，同一资料在文末只列一次。完整写法见[写作指南](docs/writing.md#链接文章与引用资料)。

### 修订记录与教程排版

在文章 frontmatter 中添加可选的 `revisions`，文末会显示可展开的修订记录。每条记录包含日期和纯文本说明，按时间倒序排列。文章的更新日期取最新修订与 `updatedDate` 中较晚的一个，首页最近更新和 Open Graph 同步使用该日期。RSS 保留原发布日期。

```yaml
revisions:
  - date: 2026-12-21
    summary: 补充子目录部署示例。
```

写教程时，用 `:::steps` 包裹有序列表，用 `:::filetree` 包裹嵌套的无序列表。两者都可添加标题，详见[写作指南](docs/writing.md#步骤与文件树)。

正文引用 `public/` 下的图片时，使用 `/covers/sky.svg` 这样的站内路径。构建时会为能识别的图片补齐尺寸、懒加载和异步解码属性，减少加载时的排版跳动。已有尺寸和外部图片保持原样。

**使用过 MDX 加密块的站点请注意**，旧版本可能将加密块正文和内联口令写入公开页面。升级后请重新构建并部署站点和搜索索引，清理旧缓存，替换可能已公开的口令等敏感信息。私密口令建议使用环境变量。

### 图表

使用内置 Mermaid 指令绘制图表：

```md
:::mermaid[发布流程]
flowchart LR
  草稿 --> 构建 --> 发布
:::
```

完整的 frontmatter、配置和 Markdown 扩展，请参阅[开发指南](docs/development-guide.md)。

## 部署

SoraPaper 构建为静态站点。执行构建后，将 `dist/` 上传到任意静态托管服务：

```bash
pnpm run build
```

部署前，请在 `sorapaper.ts` 设置正式地址：

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

GitHub Pages 的项目站点通常需要账户地址和仓库路径：

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

Cloudflare Workers 保留提交的 `wrangler.jsonc`，构建完成后执行：

```bash
npx wrangler deploy
```

Cloudflare 的构建命令为 `pnpm run build`，部署命令为 `npx wrangler deploy`。

## 安全更新

SoraPaper 是完整的站点起始项目。请将自己的配置和内容与上游更新分开处理。

从旧版升级时，请将自定义 Astro 设置合并到 `astro.config.ts`，确认后移除旧的 `astro.config.mjs`。如果自行导入了改名的 Markdown 插件，请把导入路径更新为 `.ts`。`sorapaper.ts`、文章内容和 pnpm 命令保持不变。

1. 先提交自己的站点改动。
2. 阅读 [CHANGELOG.md](CHANGELOG.md)。
3. 更新源码、安装锁定依赖并运行检查：

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

如果使用 `npm create` 初始化，请在站点旁边准备一份干净的新模板和一份原版本模板。进入 **1.5 或更高版本的新模板目录**，运行以下命令。三个目录必须互相独立。

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# 备份站点并核对预览后，再执行写入
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

默认只预览。`--apply` 仅新增主题文件，或替换与原模板逐字节相同的主题源码。省略 `--base` 时只新增缺失文件。已有升级工具的站点也能从站点目录用 `--template ../new-template` 代替 `--site`。工具不删除文件，保留配置、内容、`public/`、包清单和锁文件。退出码 2 表示仍有 `REVIEW` 项需要手动合并，安全项可能已经写入。退出码 1 表示执行出错。逐文件写入不支持整体回滚。合并完成后在站点目录复核差异、安装依赖并运行 `pnpm run doctor` 和 `pnpm run build`。

## 提交 Bug 与功能建议

请使用 GitHub 表单，以便提供可处理的信息：

- [提交 Bug](https://github.com/AllsVoid/sorapaper/issues/new/choose)：请提供版本、运行环境、复现步骤、预期结果与相关日志。
- [提出功能建议](https://github.com/AllsVoid/sorapaper/issues/new/choose)：请说明问题、预期方案和已考虑的替代方案。

提交前请先搜索已有 Issue，且不要包含密码、令牌或其他敏感信息。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动本地预览 |
| `pnpm run check` | 执行 Astro 类型与内容检查 |
| `pnpm run test` | 检查文章数据、语言切换和 Markdown 渲染 |
| `pnpm run new post "标题"` | 创建 Markdown 草稿 |
| `pnpm run doctor` | 检查配置、文章、站内链接和本地资源 |
| `pnpm run upgrade:theme --help` | 查看本地模板升级与预览选项 |
| `pnpm run build` | 将生产站点构建至 `dist/` |
| `pnpm run release:check` | 执行完整 npm 发行检查 |

## 更多文档

- [开发指南](docs/development-guide.md)：配置、内容模型与扩展点。
- [设计交接说明](docs/design-handoff.md)：视觉与无障碍规则。
- [更新日志](CHANGELOG.md)：发行与升级说明。
- [旧版 README](docs/legacy-readme.md)：精简 GitHub 首页前保留的完整配置与扩展参考。

## 许可证

[MIT](LICENSE)

## 游记功能迁移

游记功能已从主题中独立。主题不再提供 `/travel/` 路由、首页游记卡片、游记集合、地图数据及示例游记。升级前请将已有游记内容迁移到独立项目，并从旧配置中删除 `featureFlags`（含 `travel`、`japanTravelMap`）、`ui.*.nav.travel` 和 `ui.*.pages.travel*` 覆盖项。博客文章 URL 和配置合并规则保持不变。
