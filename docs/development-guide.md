# SoraPaper 设计与开发文档

本文档面向后续开发人员和 LLM 维护者，用于在现有 SoraPaper Astro 主题基础上继续开发、修复 bug、替换视觉风格或接入新功能。

## 1. 项目目标

SoraPaper 是一个内容优先的 Astro 博客主题。它的设计基准是：

- Astro Paper 的简洁、轻量、长文阅读体验。
- Fuwari、Koharu、Yukina 一类主题的柔和渐变、玻璃卡片、圆角、低饱和氛围和轻装饰。
- 静态优先，默认少 JavaScript，不把个人博客做成重型前端应用。
- 可配置、可二次开发、可长期维护。

后续开发时不要偏离这几个方向。新增功能应优先保持主题轻量，视觉增强应服务于内容阅读，而不是抢占正文注意力。

## 2. 技术栈

当前项目使用：

- Astro：页面、路由、静态生成。
- Astro Content Collections：文章和友链内容建模。
- 主题内部 i18n：默认支持中文和英文，无可见语言前缀。
- MDX：允许文章中使用组件。
- CSS variables：设计 token、明暗主题、多主题色。
- 少量原生浏览器 JavaScript：Pagefind 搜索弹窗、主题切换、阅读进度条。
- RSS 和 sitemap Astro 集成。

当前 `package.json` 脚本：

```bash
pnpm install --frozen-lockfile
pnpm run dev
pnpm run doctor
pnpm run check
pnpm run test
pnpm run build
pnpm run preview
```

依赖使用固定版本，提交 `pnpm-lock.yaml`。项目自检要用 `pnpm run doctor`，避免与 pnpm 自带的诊断命令混淆。

中英文 README 介绍主题和上手流程。用户操作详见[主题配置](configuration.md)、[写作指南](writing.md)和[部署与升级](deployment.md)。修改指南时同步更新对应的 `.en.md` 文件。

### 作者命令

`scripts/cli.ts` 按命令加载 `new.ts`、`doctor.ts` 和 `upgrade.ts`。保留独立脚本入口和退出码，升级预览无需导入站点配置。新增创建选项时在 `scripts/new.ts` 的命令表登记，复用 `src/lib/content-schema.ts` 校验，预览和写入共用文件生成逻辑。列表字段用逗号分隔，友链沿用公开格式。用 `scripts/authoring.test.ts` 检查生成文件、预览和错误路径，用 `tests/initializer.ts` 检查打包后独立站点的命令入口。

### TypeScript 与 JavaScript

主题代码、Astro 配置、Markdown 插件、写作工具和测试都使用 TypeScript。Node 通过 `--experimental-strip-types` 直接执行写作工具和测试。它们及其依赖使用可擦除的类型语法，类型导入写成 `import type`，相对导入带 `.ts` 后缀，运行时不用 `@/` 别名。运行 `pnpm run check` 检查类型，无需生成单独的 JavaScript 副本。

`scripts/npm-package-lock.mjs` 负责 npm 打包前后的锁文件处理。Astro 的 `is:inline` 脚本由浏览器直接执行，保持原生 JavaScript。

### npm 发布

本仓库发布主题模板 `sorapaper-astro-theme`，包含建站用的 `.gitignore`。运行 `npm create sorapaper-astro-theme@latest <目录>` 时，npm 会调用独立发布的 `create-sorapaper-astro-theme`，将模板复制到站点目录。

首次发布前，先将 `.github/workflows/publish.yml` 合入 `master`。在 [npm 包设置](https://www.npmjs.com/package/sorapaper-astro-theme/access) 的 **Trusted Publisher** 中选择 **GitHub Actions**，填写 `AllsVoid`、`sorapaper` 和 `publish.yml`，环境名留空，勾选 `npm publish`。工作流通过 [OIDC](https://docs.npmjs.com/trusted-publishers/) 认证，无需保存 npm Token。

等 `master` 最新提交的推送 CI 通过后，在 GitHub **Actions → Publish to npm → Run workflow** 选择 `master` 并运行。推送和打标签都不会触发发布。工作流只接受尚未发布且高于 npm `latest` 的正式版本（`X.Y.Z`），打包后核对锁文件和 `.gitignore`，再以 `latest` 发布。可用 `npm view sorapaper-astro-theme@latest version --registry=https://registry.npmjs.org/` 核对结果。

### 独立站点升级

在干净的新模板中运行 `pnpm run upgrade:theme --site ../my-site --base ../original`。也可以在已有工具的站点中使用 `--template ../new-template`。没有安装依赖时可直接运行 `node --experimental-strip-types scripts/upgrade.ts` 并附加相同参数。三个目录不能嵌套，`--base` 应指向原版本的干净模板。

`scripts/upgrade.ts` 只读取清单和文件，扫描范围是 `src` 内的主题代码和顶层 `scripts/*.ts`。默认仅预览，加 `--apply` 才写入。三方比较时仅自动替换与原版逐字节相同的文件，保留本地改动和删除。没有原模板时仅能新增缺失文件。工具拒绝链接路径，保留个人内容、配置、静态资源、清单和锁文件。逐文件写入前再次核对原文件，不保证整批回滚。

遇到上游删除、修改冲突或需要合并的清单与构建配置时报告 `REVIEW` 并返回 2，安全项仍可写入。返回 1 表示执行错误。先备份站点，核对清单里的脚本、依赖版本和配置差异，合并后重新运行 `doctor` 和生产构建。维护工具时用临时目录测试预览、重复执行、用户修改、删除和目录链接。

## 3. 目录结构

```text
.
├─ astro.config.ts
├─ package.json
├─ sorapaper.ts
├─ tsconfig.json
├─ README.md
├─ README.zh-CN.md
├─ docs/
│  ├─ configuration.md / configuration.en.md
│  ├─ writing.md / writing.en.md
│  ├─ deployment.md / deployment.en.md
│  ├─ design-handoff.md
│  └─ development-guide.md
├─ scripts/  # cli.ts、new.ts、doctor.ts、upgrade.ts 和 npm-package-lock.mjs
├─ public/
│  ├─ assets/
│  │  └─ social/
│  ├─ avatar.svg
│  ├─ favicon.svg
│  ├─ covers/
│  └─ friends/
└─ src/
   ├─ components/
   ├─ config/
   ├─ content/
   ├─ layouts/
   ├─ lib/
   ├─ pages/
   ├─ styles/
   └─ content.config.ts
```

关键目录职责：

- `sorapaper.ts`：用户统一配置入口，包括站点信息、默认 Open Graph 图片、作者、功能开关、Now 卡片和多语言页面文案。
- `src/config/theme.ts`：内部默认主题配置，会被 `sorapaper.ts` 强覆盖。
- `src/i18n/ui.ts`：内部默认本地化界面文案，会被 `sorapaper.ts.ui` 强覆盖。
- `src/styles/global.css`：全局样式和视觉 token，是视觉一致性的核心文件。
- `src/content.config.ts`：注册文章、友链和个人空间集合，校验规则与写作命令共享 `src/lib/content-schema.ts`。
- `src/content/blog`：示例文章，支持 `.md` 和 `.mdx`。
- `src/content/friends`：友链内容。
- `src/content/{moments,photos,projects,collections}`：个人空间内容。开关关闭时注册空加载器，旧站无须创建目录。
- `src/lib/space.ts`：启用页面、相册标题、文章译文匹配和写作统计。构建与自检共用页面和相册规则。
- `src/lib/posts.ts`：文章查询、排序、slug、阅读时间、标签、归档、译文查找和相邻文章工具函数。
- `src/lib/paths.ts`：统一处理 `site.base`、站内链接、public 资源路径和绝对 URL。
- `src/i18n`：语言配置、路径工具和界面文案翻译表。
- `src/layouts`：页面骨架，主要是全站布局和文章布局。
- `src/components`：可复用 UI 组件。
- `public/assets/social`：社交栏 SVG 图标资源，侧栏会根据 author link 的 `label` 或 `icon` 自动匹配。
- `src/pages`：Astro 文件路由。

## 4. 架构说明

整体数据流：

```mermaid
flowchart TD
  RootConfig[sorapaper.ts] --> ThemeConfig[theme.ts]
  RootConfig --> I18nUi[i18n/ui.ts]
  ThemeConfig --> Layouts[Layouts]
  ThemeConfig --> Components[Components]
  ContentConfig[content.config.ts] --> ContentCollections[Content Collections]
  ContentCollections --> PostUtils[posts.ts]
  PostUtils --> Pages[Pages]
  Components --> Pages
  GlobalCSS[global.css] --> Layouts
  GlobalCSS --> Components
  Pages --> StaticOutput[Static Site Output]
```

页面路由：

- `/`：首页，展示 Hero、最新文章、侧栏信息。
- `/posts/[...slug]/`：文章详情页。
- `/page/[page]/`：从第 2 页开始的首页文章列表。
- `/categories/` 和 `/categories/[category]/`：分类总览和分类详情。
- `/archive/` 默认按年月归档，`/archive/#series` 展示系列。
- `/tags/`：标签总览。
- `/tags/[tag]/`：标签详情页。
- `/series/` 兼容旧链接，跳转到归档的系列视图。站点地图排除此跳转页，保留归档页和系列详情。
- `/series/[series]/`：按阅读顺序展示系列文章。
- `/about/`：关于页。
- `/moments/`、`/photos/`、`/photos/[album]/`、`/projects/`、`/collections/` 和 `/stats/`：可选个人空间页面，入口集中在关于页。
- `/friends/`：友链页。
- `/rss.xml`：RSS 输出。
- Pagefind 在生产构建后生成 `/pagefind/` 静态搜索资产，客户端按当前语言过滤。

路由本身保持无可见语言前缀。部署到子目录时，通过 `sorapaper.ts` 的 `site.base` 和 Astro `base` 输出到类似 `/repo-name/` 的路径。新增内部路由用 `routePath()` 或 `localizePath()`，输入不带部署前缀的站内路径。即使部署目录与路由同名也要保留两段。用户填写的资源和已带前缀的路径用 `withBase()`，生成绝对地址用 `absoluteUrl()`。Markdown 中的站内资源由 `rehype-base-paths.ts` 在加密前处理。

正文和侧栏作者链接由 `authoredPath()` 处理。部署在 `/posts` 时，`/posts/about/` 优先指向文章，输出 `/posts/posts/about/`。其他同名路径有歧义时，构建和自检共用 `src/lib/site-routes.ts` 的公开路由表。例如部署在 `/tags` 时，若有 About 标签，`/tags/about/` 会指向该标签，否则保留为已带前缀的关于页地址。资源与部署目录同名时先检查完整路径在 `public/` 下是否有对应文件，分享图和封面使用相同规则。

自检在 URL 序列化后按路径段匹配部署目录，再解码目录内的路径。MDX 的原生 `a` 和 `img` 只处理静态字符串属性，自检不会执行表达式。原生 `img` 的相对地址按发布后的页面位置检查，只有 Markdown 图片允许回查内容目录。

SEO 输出集中在 `src/layouts/BaseLayout.astro`：普通页面输出 canonical、Open Graph、Twitter Card 和默认分享图；文章页通过 `PostLayout.astro` 传入 article metadata，输出 `og:type=article`、发布时间、更新时间、标签和基于 `translationKey` 的 `hreflang` alternate links。RSS、Pagefind 搜索资产和 sitemap 使用 clean routes，并通过路径工具补齐 base path。

组件分层：

- Layout：`BaseLayout.astro`、`PostLayout.astro`。
- Navigation：`SiteHeader.astro`、`SiteFooter.astro`。
- Content：`PostCard.astro`、`ArticleHeader.astro`、`TableOfContents.astro`。
- Home：`HeroSection.astro`、`Sidebar.astro`。
- Interaction：`ThemeToggle.astro`、`SearchDialog.astro`、`ScrollProgress.astro`。

## 5. 视觉系统

[v1.6 设计试验](v1.6-design.md)记录了首页、归档和阅读页的调整依据、实现范围与验收方法。列表类页面标题复用 `.page-title`，全局视觉验收标准见[设计交接规范](design-handoff.md)。

视觉系统集中在 `src/styles/global.css`。后续新增组件时，优先使用已有 token，不要随手写散落的颜色、阴影和圆角。

核心 token：

```css
--bg
--bg-soft
--surface
--surface-strong
--border
--text
--muted
--primary
--secondary
--accent
--tag
--code-bg
--radius-sm
--radius-md
--radius-lg
--radius-xl
--shadow-card
--shadow-soft
--container
--article
```

主题风格规则：

- 大面积背景使用低饱和渐变。
- 内容卡片默认使用 `.glass`。
- 文章正文宽度应接近 `--article`，不要过宽。
- Hover 效果应轻微，避免大幅缩放、强阴影或高饱和颜色。
- 深色模式必须同步检查，不要只在浅色模式下调样式。

主题色通过 `html[data-scheme]` 控制，当前包括：

- `paper`
- `sakura`
- `moon`
- `ocean`

明暗模式通过 `html[data-theme="dark"]` 控制。

## 6. 内容模型

文章、友链和个人空间通过 `src/content.config.ts` 注册。字段定义在 `src/lib/content-schema.ts`，创建命令复用 slug 约束，检查命令复用完整 schema。新增字段时同步更新示例、内容测试和消费组件。

推荐文章 frontmatter：

```yaml
---
title: "文章标题"
description: "稳定的 SEO 描述，会用于页面 meta description"
excerpt: "更自然的展示摘要，会优先显示在列表、搜索、RSS 和自动生成的 OG 图中"
slug: "astro-theme-design" # 可选：自定义文章 URL，必须唯一
lang: zh
translationKey: astro-theme-design
pubDate: 2026-07-02
updatedDate: 2026-07-03
revisions:
  - date: 2026-07-03
    summary: 补充部署步骤。
tags: ["Astro", "Design"]
category: "Frontend"
related: ["markdown-extended-code", "markdown-extended-images"]
references:
  - id: astro
    title: "Astro 文档"
    url: https://docs.astro.build/
draft: false
cover:
  src: "/covers/sky.svg"
  alt: "封面图描述"
ogImage: "/og/custom-card.png"
series: "Astro Theme"
seriesOrder: 1
pinned: true
toc: true
---
```

`blogSchema` 校验 `revisions` 的日期和非空说明，按时间倒序排列，同日保留输入顺序。日期按 UTC 比较，不允许早于发布日。晚于原更新日期的修订会更新 `updatedDate`，供文章头部、首页最近更新和 Open Graph 复用。RSS 和归档仍使用 `pubDate`。`PostRevisions.astro` 复用原生折叠块，空记录不渲染，说明不进入 Pagefind。

### 文章链接与参考资料

- `article.wikiLinks` 默认开启。`remark-wiki-links.ts` 将正文里的 `[[目录/slug#章节-id|标签]]` 转成普通链接。省略标签时显示 slug。ID 使用目标文章实际生成的标题锚点，精确匹配，不自动切换到译文。slug 格式与内容校验共用 `post-slug.ts`。
- `remark-citations.ts` 使用 `referencesSchema` 校验可选的资料列表。正文 `:cite[astro]` 按首次出现顺序编号，同一条资料只有一个文末条目，每次引用都有独立回跳链接。仅列出用过的来源，资料列表和引用标记不进入目录或 Pagefind。加密块中禁止引用指令，错误消息不输出私密资料 ID。
- `astro.config.ts` 从主题默认值和双语文案读取插件选项。这些模块也会被 Node 直接导入，运行时依赖使用显式扩展名和相对路径。
- `rehype-post-links.ts` 在路径改写和加密后收集站内文章链接，给来源位置设置 ID，将链接记录写入 `remarkPluginFrontmatter`。不要从原始 Markdown 推导引用关系。普通链接支持根相对路径和相对当前文章的路径，不分析动态 JSX、脚本或外部网址。
- `src/lib/post-links.ts` 的 `indexPostLinks` 同时供文章路由和 `scripts/doctor.ts` 使用。公开文章引用不存在的 Wiki 目标、章节或资料 ID 会使构建失败。自检还会把草稿正文的缺失引用作为警告。自检用 `remark-mdx` 解析 MDX，不执行其中的代码。

- Astro MDX 在自定义 rehype 插件之前执行 `rehype-raw`，会将 `data-*` 属性转为驼峰形式。加密、路径和链接插件需兼容两种写法。`remark-encrypted.ts` 与 `rehype-encrypted.ts` 核对块数，数量变化时终止构建。修改这条管线后，用真实 `.mdx` 文章构建，检查正文、内联口令和私密链接没有出现在公开 HTML、预览或搜索索引中，再验证解锁。

### 其他 Markdown 扩展

- `remark-callouts.ts` 为 `:::steps` 的有序列表和 `:::filetree` 的无序列表添加样式类，`list-blocks.css` 绘制序号、连线及文件图标。标题可选，原生列表语义和嵌套内容保留。
- `rehype-image-dimensions.ts` 在路径改写后、加密前处理图片。按文章缓存结果，校验真实路径属于 `public/` 后，使用 Astro 的 `imageMetadata` 读取最多 512 KiB。无法识别时保留原标记。显式宽高优先，自动标记的图片通过 CSS 自适应，实况照片和画廊保留原来的裁切规则。

- 文章支持 `:::note`、`:::info`、`:::tips`、`:::warning`、`:::success` 和 `:::error` 提示块。
- 提示块由 `remark-directive` 解析，并通过 `src/lib/markdown/remark-callouts.ts` 转换为 `<aside class="callout callout-{type}">`。
- 可使用 `:::warning[自定义标题]` 覆盖默认标题。
- `tip` 是 `tips` 的兼容别名。
- 文章支持 `:::details[标题]` 折叠块，默认输出原生 `<details>` / `<summary>`；可用 `{open=true}` 默认展开。
- 文章支持 `::::tabs` 包裹多个 `:::tab[标题]`，标签切换使用纯 CSS。访问指向隐藏面板内的锚点时，文章脚本会选择对应标签页。
- 文章可以继续使用标准 Markdown 图片语法 `![alt](src)`。
- 代码块由 Astro/Shiki 在构建时高亮，`src/lib/markdown/code-blocks.ts` 负责解析 fence meta、标记行号/高亮/diff，并在 rehype 阶段包裹为 Apple 风格代码窗口。支持 `title="..."`、`url="..."`、`linkText="..."`、`mark:1,3-4`、`ins:1`、`del:2`、`noLineNumbers` 和 `lineNumbers=false`。
- `sorapaper.ts` 的 `codeBlocks.copyButton` 和 `codeBlocks.lineNumbers` 控制默认复制按钮与行号显示；旧文章无需迁移，未写 meta 的代码块会显示语言名。
- `astro.config.ts` 在 Shiki 浅色主题中单独调整关键字和新增行颜色。代码栏在构建时按内容语言读取 `ui.*.code`，保留文件名大小写，操作区排除在 Pagefind 索引外。`ArticleMedia.astro` 通过 `onArticleMedia` 同步展开状态、图标和辅助标签，覆盖动态和解锁内容。
- 文章支持 `:::encrypted[公开标题]{password="页面输入密码"}` 局部加密块，用 `:::encrypted` 和 `:::` 包围要加密的内容。`src/lib/markdown/remark-encrypted.ts` 负责识别 directive 并保留块内 Markdown 继续渲染，`src/lib/markdown/rehype-encrypted.ts` 在 rehype 管线末尾把最终 HTML 用 AES-256-GCM 加密。构建时密码优先来自 directive 的 `password`/`passphrase` 属性，也可来自 `SORAPAPER_ENCRYPTION_KEYS` JSON、`SORAPAPER_ENCRYPTION_KEY_{KEY}` 或默认 `SORAPAPER_ENCRYPTION_KEY`；文章页仅在正文包含 `:::encrypted` 时加载 `EncryptedBlockLoader.astro`，浏览器端使用 Web Crypto 的 PBKDF2-SHA-256 派生密钥后解锁。`password` 不会输出到最终 HTML，但会留在 Markdown 源文件和仓库历史中；真正私密的密码应使用环境变量。同一 `key` 的多个块会在一次输入后一起尝试解锁。加密前校验会拒绝嵌套加密块、Mermaid 源码中的加密块，以及块内的脚注定义和链接定义。请将私密说明改为块内普通文本，链接使用行内形式。回归测试检查加密标题不进入 Astro 目录或 HTML。
- 数学公式由 `remark-math` 解析，并通过 `rehype-katex` 在构建时渲染。行内公式使用 `$E = mc^2$`，块级公式使用 `$$...$$`，公式内容为 LaTeX 数学语法。
- 所有嵌入均输出常驻原站链接。Bilibili 的 `p` 或 `page`、`cid`、`t` 和 YouTube 的 `t`、`start` 或 `#t` 在校验后同步写入嵌入地址和原站链接。不要直接透传分享链接的查询字符串。
- 音乐和视频引用由 `src/lib/markdown/remark-media-embeds.ts` 在构建期转换。推荐使用标准叶子 directive：`::music{provider="netease" ref="19723756"}` 和 `::video{provider="youtube" ref="M7lc1UVf-VE"}`。`provider` 指定平台，统一的 `ref` 保存平台原生引用；网易云与 QQ 默认是单曲，也支持 `type="playlist"`、`type="album"` 和 `type="artist"`。Spotify 使用 `track:ID` / `album:ID` / `playlist:ID`，Bilibili 支持 `BV…` / `av…` / `ep…`。
- `MusicPlayerLoader.astro` 按需加载 APlayer，`src/lib/music-player.ts` 从 Meting API 读取网易云与 QQ 的曲目信息。本地音乐使用 `src` 和必填的 `title`，可选 `artist`、`cover` 与内联 `lyric`，站内文件应放在 `public/`。音频设为 `preload="none"`，保留原始链接。列表和播放错误分别提示，捕获音频错误以阻止 APlayer 自动跳曲，重试由读者触发。Spotify 与视频使用官方 HTTPS iframe、`loading="lazy"`、受限 `allow` 权限和严格 referrer policy。
- 解析器也支持平台完整 URL 写法，并兼容旧的 `:::music URL:::`、`:::video URL:::` 和空容器形式。它只接受已知域名、合法平台引用或安全的 HTTP(S)/站内本地媒体路径；缺少必要属性或无法识别的输入会让构建失败。短链不会在构建期联网解析，平台映射应继续集中在本地适配器中。
- Mermaid 图表使用 `:::mermaid[可选标题]` directive，由 `src/lib/markdown/remark-mermaid.ts` 转换为带源码 fallback 的 `<figure class="mermaid-block">`；文章页仅在原文包含 `:::mermaid` 时挂载 `MermaidLoader.astro`，动态加载官方 `mermaid` 包并按当前 CSS token 渲染 SVG。Mermaid 使用 `securityLevel: "strict"`，主题只承诺静态图表语法，不支持图表源定义的点击事件、不安全 HTML 或交互扩展；宽图在移动端保持原尺寸并可横向滚动，点击、触摸或键盘激活可打开 SVG 放大预览。
- 脚注由 `remark-gfm` 解析，使用标准 Markdown footnote 语法：正文写 `[^1]`，底部写 `[^1]: 脚注内容`。脚注样式集中在 `src/styles/global.css` 的 `.footnotes` 和 `data-footnote-*` 选择器。
- 文章的 `h2`、`h3` 和 `h4` 标题会复用 Astro 生成的稳定 `id`；文章页脚本在最终 DOM 中追加锚点链接，点击锚点会跳转并复制完整小节 URL。
- 文章支持 `:::img{src="..." alt="..."}` 图片块，用于图注、缩放、链接、图片来源和实况图片；`scale` 表示相对正文宽度的百分比，默认 `100`。`live` 非空时，构建阶段输出静态图片 fallback 和 LivePhotosKit 初始化数据，文章页由 `LivePhotoLoader.astro` 按需加载 Apple LivePhotosKit JS。Live Photo 素材应使用同一实况照片导出的 JPEG + MOV 配对；已验证可播放素材中 JPEG 的 `Apple:MediaGroupUUID` 与 MOV 的 `Keys:ContentIdentifier` 一致，MOV 还包含 `NRT Metadata` / `mebx` 元数据轨道和 `StillImageTime`。
- 文章支持 `::::gallery[可选标题]{layout="carousel" rounded="true"}` 包裹多个 `:::img` 图片块。`layout` 可选 `carousel`（默认普通轮播）或 `stack`（扑克牌式层叠）；文章页仅在原文包含 `:::gallery` 时挂载 `GalleryLoader.astro`，支持按钮、圆点、方向键、触控拖动和横向滚轮。`rounded` 默认是 `true`，设为 `false` 时 gallery 及其内部图片使用直角；独立 `:::img` 也支持同一属性。无 JavaScript 时所有图片按文档顺序显示，嵌套图片仍保留图注、链接、来源和 Live Photo 能力。
- 扩展语法预览文章位于 `src/content/blog/markdown-extended-preview.md`，新增或调整扩展语法时同步更新。
- 新增其他 `:::name` 扩展时，优先放在本地 remark 插件中，并同步更新 README、预览文章与文章样式。

Live Photo 元数据排查命令：

```bash
exiftool -a -G1 -s -MediaGroupUUID -ContentIdentifier -StillImageTime photo.jpg live.mov
ffprobe -hide_banner -show_format -show_streams -of json live.mov
```

维护约定：

- `title`、`description`、`pubDate` 是必填字段。
- `excerpt` 是可选展示摘要；首页卡片、文章头部、搜索结果、RSS 和自动生成的 OG 图会优先使用它，没有时回退到 `description`。
- 日期按 UTC 显示和归档。建议使用 YYYY-MM-DD。
- 已发布文章的 slug 全站唯一，同一语言下的 translationKey 唯一。标签不能为空，标签和系列各自检查同名路径冲突，报错包含涉及的文章 ID。
- `lang` 省略时兼容旧文章，默认为 en。当前支持 `zh` 和 `en`，用于文章过滤、搜索索引和 RSS 输出。
- 同一篇文章的不同语言版本应使用相同的 `translationKey`，便于后续实现文章互译跳转。
- `draft: true` 的文章不会进入列表和详情路由。
- `cover.alt` 必须可读，避免空 alt 描述用于重要封面。
- 文章默认生成 `/og/posts/{slug}.svg` 和 `/og/posts/{slug}.png` Open Graph 图片；`ogImage` 可手动覆盖元信息使用的图片，未指定时文章页会使用 PNG 生成图。
- 文章页分享面板位于 `src/components/PostShare.astro`，支持复制链接、系统分享、下载 SVG/PNG、分享到 X/微博/Telegram，以及微信二维码。微信自定义分享需要 JS-SDK、签名接口和可信域名，不作为静态主题默认能力。
- 标签命名要统一，例如不要混用 `frontend`、`Frontend`、`front-end`。
- `toc: false` 可用于短文或无标题层级文章。

友链 collection：

```yaml
---
name: "Astro"
description: "The web framework for content-driven websites."
href: "https://astro.build"
avatar: "/friends/astro.svg"
tags: ["Framework", "Frontend"]
---
```

## 7. i18n 实现说明

核心文件：

- `src/i18n/config.ts`：定义 `defaultLocale`、`locales`、语言名称、路径生成和语言切换工具。
- `src/i18n/ui.ts`：定义中文和英文默认界面文案，并用 `sorapaper.ts.ui` 覆盖。
- `src/layouts/BaseLayout.astro`：共享页依次使用有效的 `?lang=`、已保存偏好和 `site.defaultLocale`。直达文章按文章语言显示，已有偏好保留给共享页。显式指定另一种语言时优先跳至译文。
- `src/components/SiteHeader.astro`：提供语言图标按钮，切换当前 locale；文章页会跳到对应译文 slug。

路由策略：

- 页面 URL 不带 `/zh` 或 `/en` 前缀。
- 首页、归档、标签、关于、友链等公共页面同时渲染中文和英文区块，通过 `html[data-locale]` 显示当前语言。
- 文章详情页按文章文件 slug 生成无前缀路径，语言切换时通过 `getTranslatedPost(post, posts, targetLocale)` 根据 `translationKey` 跳转到对应译文文章；没有译文时不跳转，只切换 `html[data-locale]` 和 `localStorage.locale`，并显示 `ui.{locale}.article.translationUnavailable` 提示。
- 文章列表通过 `getPublishedPosts(locale)` 按 frontmatter 的 `lang` 过滤。文章页使用同语言文章列表和 `getAdjacentPosts(posts, currentPost)` 生成上一篇/下一篇导航。
- 搜索索引输出所有文章，客户端按当前 `data-locale` 过滤结果。

路径工具：

- `localizePath(locale, path)`：生成无语言前缀但包含 `site.base` 的内部链接，参数用于兼容调用位置。
- `switchLocalePath(targetLocale, currentPath)`：生成带 `?lang=` 的兼容切换链接，主要用于非 JS fallback。
- `getLocaleFromParams(Astro.params)`：保留给未来动态语言路由兼容，当前主要使用 `localStorage.locale`。
- `withBase(path)` 和 `absoluteUrl(path)`：用于 public 资源、RSS、sitemap、OG 图和分享链接，避免子目录部署时路径丢失 base。

新增语言时需要：

1. 在 `src/i18n/config.ts` 增加 locale 类型。
2. 在 `sorapaper.ts` 增加完整界面文案。
3. 在 `src/lib/content-schema.ts` 扩展 `lang` enum。
4. 添加对应语言文章内容。
5. 检查导航、搜索、RSS、归档、标签页是否支持新语言显示和过滤。

## 8. 页面实现说明

### 个人空间

- `src/pages/[space].astro` 只为 `enabledPages(themeConfig.space)` 返回的名字生成静态页面。`src/pages/photos/[album].astro` 从公开照片中收集相册。导航和布局分别在 `src/components/space/SpaceNav.astro`、`src/layouts/SpaceLayout.astro`。关闭模块后，自检也不再加载对应目录或承认其路由。
- 动态按 `date` 倒序展示，使用文章的 Markdown 管线和 `ArticleMedia.astro`。多条动态共享页面，不分配文章反向链接 ID。项目与书影音通过 `related` 查找公开文章及其同语言译文。个人空间条目不加入文章归档、RSS、引用索引或 Pagefind。
- 动态可以使用文章的 `references` 格式。省略 `lang` 时，引用文案使用站点默认语言。构建与自检通过 `indexPostLinks` 单向校验动态的 Wiki 目标、章节和资料引用，草稿问题在自检时给出警告。
- `rehype-moment-references.ts` 在加密前按动态文件的相对路径给生成的脚注和资料引用添加独立前缀，同步处理回链和无障碍标签。加密块内可引用块外的公开脚注，解锁后双向跳转。普通标题锚点保持原值。文章链接索引仍在加密后运行。
- 照片和 Markdown 图片共用 `inspectLocalImage` 的路径检查和 512 KiB 文件头上限。仅 `exif: true` 的本地照片在构建时通过 `src/lib/photo-exif.ts` 调用 `exifr`，只发布相机型号、镜头和曝光参数。文件缺失、元数据不完整或远程图片均可使用手填值。不要把原始 EXIF 对象传给组件。
- 开启统计时，`rehype-word-count.ts` 在加密之后统计公开文本，结果写入 `remarkPluginFrontmatter.sorapaperWords`。普通链接文字计入正文，Markdown、原生 HTML 和 MDX 的行内代码与代码块均排除。读取 Markdown 和 MDX 一律用 `render()`，缺值记零，不回退到源文件。发布月份用 UTC，译文覆盖率只计算存在另一语言公开译文的文章。同语言的 `seriesTotal` 必须一致且不小于已发布数量。
- 修改 Markdown 插件后，可以用 `pnpm exec astro sync --force` 清除旧的内容缓存。验证无 `space` 的配置、部分启用、无公开条目、子目录部署和加密 MDX，检查构建结果中的文章链接、统计数值和媒体解锁。

### 首页

入口为 `src/pages/index.astro` 和 `src/pages/page/[page].astro`。两者复用 `src/components/HomePage.astro`。

- 每种语言分别排序和分页，`home.postsPerPage` 默认 6。列表、分页、静态路由与 `scripts/doctor.ts` 都使用这个值。置顶文章优先填满第一页，其余文章按时间倒序，避免重复。
- 按两种语言的最大页数生成路由。较短的语言退回最后一个有效页面并提供该页链接。第 1 页始终是 `/`。
- `home.hero.enabled` 只控制第 1 页的首屏介绍。第 2 页起或关闭介绍时，列表标题升为 h1，文章卡片使用 h2。`artwork` 仅控制装饰图。`Sidebar.astro` 按 `home.sidebar` 数组顺序输出模块，没有可见模块时列表改用居中的单栏。
- 侧栏的最近更新只在第一页展示，最多列出 3 篇更新日期晚于发布日期的文章。热门标签复用 `getAllTags` 的排序取前 8 个。随想与 `/moments/` 共用 `getPublishedMoments`，第一页按语言取 `home.momentsLimit` 条（默认 3）。手机入口与侧栏共用这组数据。
- `pnpm new moment "正文"` 创建带时间戳的 `.md` 草稿。侧栏优先用 `summary`，省略时读取 `remarkPluginFrontmatter.sorapaperMomentSummary`。`rehypeMomentSummary` 在加密后复用字数统计的公开文本过滤规则，独立于统计开关。禁止从原始 Markdown 截取摘要。跨语言随想锚点只切换当前页面语言，保留读者偏好。
- 自定义卡片用 `src/lib/sidebar-card.ts` 在构建时处理正文。卡片只接受简单排版和链接，禁用原生 HTML，不进入文章链接、加密或搜索流程。`doctor` 检查两种语言的站内链接。

### 主导航

`src/config/types.ts` 提供内置路由表，`src/lib/navigation.ts` 根据 `navigation` 解析双语标签，跳过未启用的个人页面。`SiteHeader.astro` 给站内路由补上部署前缀，外链和锚点保持原值。切换语言时更新按钮和主导航的可访问名称。自定义链接的站内路径和 Markdown 卡片都从站点根路径算起。

宽度不超过 64em（默认字号下 1024px）时，主导航用原生 Popover 展开。浏览器不支持时保留可横向滚动的链接行。移动端与桌面复用同一份链接，焦点离开菜单及其按钮时关闭菜单。验证搜索回焦和跨断点关闭，无脚本时也要限制已打开菜单的范围。

修改首页布局时注意：

- 桌面端只有在存在侧栏内容时才分栏。
- 移动端侧栏必须下沉。
- Hero 可以有视觉装饰，但不能影响首屏阅读层级。

### 文章页

入口：`src/pages/posts/[...slug].astro`

职责：

- 使用 `getStaticPaths()` 为已发布文章生成静态路由。
- 在 `getStaticPaths()` 内对每篇已发布文章调用一次 `render(post)`，统一读取 Markdown 与 MDX 的标题及插件元数据，构建双向关系。将 `post`、`headings`、`Content` 和当前文章的关系传给布局。
- `article.backlinks` 默认开启。`PostConnections.astro` 按正文首次提及顺序列出目标，反向链接按来源文章发布时间倒序排列。按文章去重，保留首次提及的章节和回跳位置，跳过自身和草稿。关闭面板时保留 Wiki 解析与校验。
- `article.linkPreview` 默认开启，独立于文末面板。`indexPostLinks` 只将已发布的非自身目标放入 `previews`。每个目标共用一个 `PostLinkPreview.astro` 提示框，重复提及通过序号匹配。只输出标题、摘要和发布日期，预览不计入 Pagefind。

布局：`src/layouts/PostLayout.astro`

注意：

- TOC 依赖 `render(post)` 返回的 `headings`。
- `post.data.toc` 控制是否显示目录。
- 正文样式由 `.article-content` 提供。
- `src/lib/related.ts` 按同系列加 10 分、每个共同标签加 3 分、同分类加 2 分排序，同分按发布时间倒序。自动推荐排除上下篇、关系面板已列出的文章、草稿、其他语言和当前文章。显式 `related` 按给定顺序优先，空数组禁用。最多显示 3 篇，推荐区不进入搜索。
- 点击分享按钮、按 Enter 或空格可打开面板，Esc 关闭并归还焦点。轻触面板外部时，浏览器可能只触发 `pointerup`，不产生 `click`。两种事件都要能关闭面板，触摸滚动时不要在 `pointerdown` 就关闭。
- 分享面板相对文章元信息行定位。宽度不超过 760px 或高度不超过 500px 时采用两列按钮，点微信后才加载二维码。其余视口打开面板即显示二维码。仅在面板展开时监听窗口大小变化。二维码绘制成功后缓存，失败时允许重新展开并提供手动复制。修改断点时同步检查 `PostShare.astro` 的媒体查询和 `matchMedia`。
- 目录组件只在存在可展示的标题时输出节点。移动端勿依靠最后一个子元素判断目录，纯正文和仅有加密标题的文章没有目录节点。

### 归档、系列、分类与标签

入口：

- `src/pages/archive.astro`
- `src/pages/series/index.astro` 与 `src/pages/series/[series].astro`
- `src/pages/categories/index.astro` 与 `src/pages/categories/[category].astro`
- `src/pages/tags/index.astro`
- `src/pages/tags/[tag].astro`

工具函数：

- `getArchiveGroups(posts)`
- `getAllSeries(posts)`
- `getAllTags(posts)`

归档的两个视图共用当前语言的已发布文章。页面在语言区块外使用唯一的 `#series`，由 CSS `:target` 切换视图。验证时检查旧链接的 `?lang=en` 参数、浏览器前进后退、无脚本切换和系列详情的返回链接。

新增筛选、分页或分类页面时，优先在 `src/lib/posts.ts` 扩展工具函数，避免每个页面重复实现。

### 关于与友链

入口：

- `src/pages/about.astro`
- `src/pages/friends.astro`

关于页读取 `themeConfig.author`。友链页读取 `friends` collection。

## 9. 核心工具函数

文件：`src/lib/posts.ts`

已有函数：

- `src/lib/post-data.ts` 封装不依赖 Astro 运行时的文章处理逻辑。用 `pnpm run test` 验证路由、排序、UTC 日期、语言切换及 Markdown 渲染。
- `getPublishedPosts(locale)`：读取指定语言的非草稿文章，按发布时间倒序。
- `getPinnedPosts(locale)`：返回指定语言的置顶文章。
- `getPostSlug(post)`：优先使用 frontmatter 的 `slug`，否则从 content entry id 得到 slug。
- `getPostHref(post)`：生成无语言前缀的文章链接。
- `getReadingTime(body, locale)`：按中英文混合内容粗略计算本地化阅读时间。
- `formatDate(date, locale)`：按当前语言格式化日期。
- `getAllTags(posts)`：生成标签计数和路径安全 slug；`getTagSlug(tag)` 会保留中文等 Unicode 字母数字字符，并规范化路径敏感字符。
- `getArchiveGroups(posts)`：按年份分组文章。

- `src/lib/categories.ts` 按分类 slug 汇总。同一 slug 对应不同名称时报告冲突。切换语言优先匹配相同 slug，其次按 translationKey 找唯一对应分类。缺少译文或存在歧义时显示空状态。
- `scripts/doctor.ts` 检查站点和本地资源。新增路由时同步更新其中的路由集合。

## 10. 交互功能

### 明暗模式

组件：`src/components/ThemeToggle.astro`

机制：

- 使用 `localStorage.theme` 保存用户选择。
- `BaseLayout.astro` 内联脚本在页面加载前读取设置，减少主题闪烁。
- 深色样式由 `:root[data-theme="dark"]` 提供。

修改建议：

- 新增样式时必须同时考虑深色模式。
- 不要在组件里硬编码深色颜色，优先扩展 token。

### 多主题色

组件：`src/components/SiteHeader.astro`

机制：

- 按 `sorapaper.ts` 的 `colorSchemes` 顺序循环。去重后仅有一种配色时隐藏按钮，空列表回退到 `paper`。
- 当前值保存在 `localStorage.scheme`。
- CSS 通过 `:root[data-scheme="..."]` 修改 `--primary`、`--secondary`、`--accent`。
- `src/config/presentation.ts` 在合并配置后校验配色、字体、外观范围、首页和导航。`BaseLayout.astro` 只为启用的自定义配色生成 CSS。自定义配色的选择器优先于同名内置配色。亮色和暗色使用不同选择器，缺少暗色定义时沿用基础暗色。字体、圆角和模糊沿用全局变量，禁止将未经校验的用户 CSS 拼入页面。
- 页面和文章共用 `--font-site`，代码使用 `--font-mono`。没有配置 `site` 时默认引用 `--font-sans`，只有旧版 `serif` 字体时改用 `--font-serif`。读者主动切换字体时，`ReadingPreferences.astro` 通过 `--reader-font` 覆盖正文与预览，选择默认会移除该覆盖。

### 搜索

组件：`src/components/SearchDialog.astro`

`pnpm dev` 通过 `src/lib/dev-pagefind.ts` 在首次收到搜索请求时生成内存索引。开发服务器从自己的监听地址读取公开文章渲染后的 HTML，交给 Pagefind 处理。并发请求共用一次索引生成，编辑文章后刷新页面再搜索即可更新。开发模式无需预先构建，也不会向 `public/` 或 `dist/` 写入索引。

`pnpm run build` 在 Astro 构建后生成 `dist/pagefind/` 供静态部署和 `pnpm preview` 使用。单独执行 `astro build` 会跳过生成索引的步骤。

机制：

- `PostLayout.astro` 将文章内容标记为 Pagefind 索引主体，并写入语言过滤字段。
- 首次非空查询才加载 Pagefind。语言切换时释放旧实例，按新语言重新选择索引并过滤结果。查询序号阻止过期请求覆盖当前结果。控件、目录、系列、相邻和推荐文章等辅助区域用 `data-pagefind-ignore` 排除。
- Ctrl / Cmd + K 打开弹窗，避开其他对话框和输入控件。上下键切换焦点，回车打开，Esc 关闭。每批取 8 条，追加后聚焦首条新增结果。区分加载中、无匹配和加载失败。
- `search.rememberRecent` 只控制历史记录。点击或用键盘打开结果后，按站点路径和界面语言保留最近 5 个关键词，可在空查询时清除。

### 阅读设置与图片预览

- `article.readingPreferences` 控制 `ReadingPreferences.astro`。正文解析前从本地读取偏好，只应用表单中存在的选项。根节点的 `data-reader-*` 属性设置 CSS 变量，正文和预览共用。专注模式通过 `data-focus-mode` 临时收起站点导航、目录和系列。其他弹窗优先响应 Esc。
- `article.lightbox` 控制 `ImageLightbox.astro`。普通图片和各个画廊独立分组。跳过已有链接、实况照片和其他交互元素。键盘和触控都可切图，关闭后还原焦点。
- `article-media.ts` 的 `onArticleMedia` 在首次加载和 `sorapaper:content-unlocked` 后扫描 DOM，按元素去重。解锁事件在内容插入后发出，`detail.root` 为原父节点。画廊和灯箱共用 `onImageSwipe`，只有水平滑动成功后才拦截随后的点击。画廊默认按文档顺序排列图片，只有在 `GalleryLoader.astro` 完成事件绑定并添加 `.is-enhanced` 后，才启用轮播裁切、卡片堆叠和键盘焦点。

### 阅读进度条

组件：`src/components/ScrollProgress.astro`

机制：

- 顶部进度条监听滚动、窗口大小和正文高度变化，使用 `scaleX()` 显示整页进度，不依赖本地存储。
- `article.rememberProgress` 独立控制文章页的 `ReadingProgress.astro` 与首页的 `ContinueReading.astro`。`track-reading.ts` 在停止滚动 350 毫秒后、切到后台或离开页面时按正文范围保存进度。每个站点路径和文章语言最多 20 条，只存文章路径和比例。
- 首页用已发布路径和标题核对历史，过滤失效路径。续读链接带一次性 `?resume=1`，文章页消费后清理该参数。普通访问显示可关闭的恢复提示，章节锚点优先。正文加载和重新排版后的位置是近似值。

如果页面出现性能问题，优先检查这里和搜索组件的事件监听。

## 11. 样式开发规范

新增组件时建议：

1. 先确认是否已有组件可以复用。
2. 使用 `.glass`、`.pill`、`.container`、`.section-title`、`.muted` 等全局工具类。
3. 局部样式写在 Astro 组件 `<style>` 中。
4. 颜色、圆角、阴影、宽度使用 token。
5. 移动端断点优先参考已有组件的 `680px`、`760px`、`780px`、`860px`、`940px`、`1080px`。

避免：

- 在多个组件里复制相同复杂样式。
- 为单个按钮写完全不同的交互语言。
- 使用高饱和背景破坏柔和风格。
- 让正文容器过宽。
- 让装饰元素遮挡正文或产生横向滚动。

## 12. 常见二次开发任务

### 修改站点信息

优先编辑根目录 `sorapaper.ts`：

- 站点名称：`name`
- 站点描述：`description`
- 作者信息：`author`
- Now 卡片：`now`
- 文章许可协议：`article.license`，可选 `cc-by-4.0`（默认）或 `cc-by-nc-4.0`。
- 导航文案。
- 首页 Hero 文案。
- 页面标题、搜索文案、文章页文案和页脚文案。

`src/config/theme.ts` 和 `src/i18n/ui.ts` 是内部默认值文件。只有在维护主题默认行为时才修改它们；普通用户配置应写在 `sorapaper.ts`。

### 新增文章

在 `src/content/blog` 下创建 `.md` 或 `.mdx` 文件，填写 frontmatter。开发前运行：

```bash
npm run check
```

### 新增页面

在 `src/pages` 下创建 Astro 文件。建议：

- 使用 `BaseLayout` 包裹页面。
- 使用 `container` 保持宽度一致。
- 页面头部样式参考 `archive.astro` 或 `tags/index.astro`。

### 新增卡片组件

在 `src/components` 下创建组件。建议：

- 使用 `glass` 作为基础视觉。
- 圆角使用 `--radius-md` 或 `--radius-lg`。
- hover 只做轻微 `translateY` 或边框色变化。

### 新增社交链接或图标

社交栏配置优先写在 `sorapaper.ts` 的 `author.links`：

```ts
links: [
  { label: "GitHub", href: "https://github.com/" },
  { label: "Email", href: "mailto:hello@example.com" },
  { label: "My Site", href: "https://example.com", icon: "website" }
]
```

侧栏会先读取 `icon`，没有 `icon` 时根据 `label` 自动匹配 `public/assets/social/*.svg`。常见内置图标包括 `github`、`email`、`x`、`wechat`、`bilibili`、`discord`、`telegram`、`linkedin`、`instagram`、`youtube`、`facebook`、`gitlab`、`rss`、`website`、`mastodon` 和 `juejin`。

新增平台时，把同名 SVG 放到 `public/assets/social/<icon>.svg`，再在 `sorapaper.ts` 中使用 `icon: "<icon>"`。

### 评论适配层

`comments.provider` 默认 `none`。文章的 `comments: false` 可单独关闭。`PostLayout.astro` 调用 `src/lib/comments.ts` 筛选当前服务的公开参数。无效配置会产生构建警告并隐藏评论区。`Comments.astro` 位于文末，排除在 Pagefind 索引外。讨论标识用 `getPostHref(post)`，包含部署前缀和末尾斜杠，译文使用独立标识。

`src/lib/comments-client.ts` 只在点击后加载服务。Giscus 通过 iframe 消息同步主题，Twikoo 支持 HTTPS 和云环境 ID，Waline 使用站点暗色选择器。调整 Twikoo 或 Waline 客户端版本时更新对应资源的完整性哈希，再验证加载、失败重试和窄屏显示。第三方脚本可访问当前页面，避免在敏感文章上启用。新增服务时同步类型、默认值、示例、双语文案和测试。

Giscus 脚本加载后还要等待当前 iframe 返回讨论元数据或尚未创建讨论的消息。仅接受来自 `https://giscus.app` 且来源窗口匹配的消息。会话失效时保留原 iframe，允许客户端在原有的 15 秒内恢复。匿名访问触发限流且服务提供登录提示时保留登录入口，其他服务错误或超时会清理当前视图，读者可点击重试。

### 新增 Open Graph 图片

建议创建专门的 OG 生成路由或脚本，不要把 OG 逻辑塞进文章页布局。OG 样式应复用主题 token。

## 13. Bug 修复指南

### 页面构建失败

优先检查：

- frontmatter 是否符合 `src/lib/content-schema.ts`。
- 日期是否能被 `z.coerce.date()` 解析。
- `cover` 是否包含 `src` 和 `alt`。
- MDX 中是否使用了未导入组件。

命令：

```bash
npm run check
npm run build
```

### 文章不显示

检查：

- `draft` 是否为 `true`。
- 文件是否在 `src/content/blog`。
- 文件后缀是否是 `.md` 或 `.mdx`。
- 是否缺少必填 frontmatter。

### 标签页 404

检查：

- 标签大小写是否混乱。
- `getAllTags()` 生成的 slug 是否和链接一致。
- 标签中是否包含仅由符号构成的内容；`getTagSlug()` 会将空白、路径分隔符、查询/锚点和其他路径敏感字符统一规范为连字符。

### 搜索无结果

检查：

- 搜索索引是否能访问：`/pagefind/pagefind.js`。
- 当前 `html[data-locale]` 是否符合预期。
- 文章是否为草稿。
- 搜索内容是否在文章正文、标题或摘要中。
- 浏览器控制台是否有 Pagefind 加载或查询错误。

### 主题切换闪烁

检查：

- `BaseLayout.astro` 的内联脚本是否仍在 `<head>` 中。
- 是否有组件在加载后覆盖了 `data-theme`。
- 是否引入了不受 token 控制的硬编码背景色。

### 移动端横向滚动

优先检查：

- 装饰元素是否超出容器。
- `pre`、`table`、图片是否没有设置 overflow 或 max-width。
- 新增组件是否写了固定宽度。

### 深色模式不可读

检查：

- 是否使用了硬编码浅色背景或深色文字。
- 新组件是否依赖 `--surface`、`--text`、`--muted`。
- 代码块、引用块、标签是否复用全局样式。

## 14. LLM 维护指南

如果由 LLM 继续开发，请遵守：

- 先读 `README.md`、`docs/design-handoff.md`、本文档和相关组件，再修改。
- 不要修改计划文件。
- 不要随意引入大型依赖。新增依赖前说明原因和替代方案。
- 不要把所有功能塞进单个组件，优先保持现有分层。
- 修改视觉时优先改 token，而不是逐个组件打补丁。
- 修改内容模型时同步更新示例文章和本文档。
- 修 bug 时先定位最小影响范围，不要顺手重构无关页面。
- 每次改动后至少运行 `npm run check`；发布前运行 `npm run build`。
- 如果当前环境没有 Node/npm，应在最终说明中明确无法验证。

LLM 推荐排查顺序：

1. 读报错栈或用户截图。
2. 定位对应路由文件。
3. 查看它依赖的组件和 `src/lib/posts.ts`。
4. 检查 content schema 和示例内容。
5. 做最小修复。
6. 运行 check/build。
7. 总结改动、验证结果和剩余风险。

## 15. 验收清单

### CI 与视觉回归

文章和动态的草稿参与元数据校验。文章的 slug 在集合写入成功后生效，草稿与公开文章重名会阻止构建。创建命令、自检和加载器仅识别小写 `.md` 和 `.mdx` 文章。草稿正文不参与生产渲染，缺少口令或正文解析失败由自检警告。公开后，同样的问题会阻止构建。

运行 `node --experimental-strip-types --test tests/content-dev.ts` 可在独立开发服务器上检查校验失败、删除和重新使用同一 slug 的完整过程。

运行 `node --experimental-strip-types --test tests/content-build.ts` 可复现 CI 的连续构建检查。测试在临时站点保留缓存，验证更换或移除口令、草稿占用同一 slug、渲染失败和清空集合后的发布结果。集合加载时清理旧记录，文章与动态延迟到当前构建渲染，确保使用本次环境变量并向构建进程传递错误。

运行 `node --experimental-strip-types --test tests/initializer.ts` 会在临时目录打包当前主题，用已发布的创建器建站，检查命令入口、锁文件和 Git 忽略规则。首次运行需要从 npm 下载指定版本的创建器。更新测试版本时一起核对发布包的 SHA-512 校验值。

`.github/workflows/ci.yml` 使用只读权限，检查 PR 和推送到 `master`、`dev` 的提交。构建后用独立的 `tests/visual` 工作区运行 Chrome 布局和交互基准。测试使用示例站点，覆盖手机、桌面、中英文和两种明暗模式，比较列位置、宽度、配色和关键交互。截图保存在本地供复核，避免把操作系统字体差异计为失败。运行方法和基准更新步骤见[视觉回归说明](../tests/visual/README.md)。

### Dependabot 依赖更新

GitHub 从默认分支 `master` 读取 `.github/dependabot.yml`。修改配置时同步到 `dev`。常规版本更新以 `dev` 为目标，安全更新仍指向默认分支，需单独审核。

`.github/workflows/dependabot.yml` 只检查本仓库面向 `dev` 的 Dependabot npm PR。冻结安装、`doctor` 和 `release:check` 通过后，独立任务仅自动批准并 squash 合并由机器人触发、只修改根目录依赖清单或锁文件的更新，包含大版本。合并成功且分支仍指向已检查的提交时才删除该分支。人工接手的 PR 需手动审核。

更新按顺序排队，每次检查最新的合并结果。若检查期间 `dev` 有新提交，工作流会停止合并。确认没有冲突后，重新运行整个工作流，以便重新检查最新的合并结果。

在仓库 Settings → Actions → General 中启用 **Allow GitHub Actions to create and approve pull requests**。默认工作流权限可保持只读。

### 功能、视觉和工程

功能验收：

- 首页可打开，文章列表正常。
- 文章页可打开，Markdown/MDX 渲染正常。
- 归档页、标签页、关于页、友链页可打开。
- `/rss.xml` 可访问。
- `/pagefind/pagefind.js` 可访问。
- 键盘可完成搜索、翻页和关闭。语言切换后结果与历史记录隔离。
- 明暗模式可切换并持久化。
- 主题色可切换并持久化。
- 阅读设置可恢复默认，专注模式可退出，首页可以续读，禁用本地存储时仍可阅读。
- 测试无目录和解锁后含画廊的文章，检查手机正文、链接点击、滑动与灯箱焦点。

视觉验收：

- 首页接近预览图：柔和渐变、玻璃卡片、清晰层级。
- 正文宽度适合长文阅读。
- 代码块、引用、表格、图片不破版。
- 375px 移动端无横向滚动。
- 深色模式对比度可读。
- Hover 和动效克制。

工程验收：

- `npm run check` 通过。
- `npm run build` 通过。
- Lighthouse Performance 目标 90+。
- 新增样式使用 token。
- 新增内容符合 Content Collections schema。
- 文档同步更新。

## 16. 后续路线建议

中期：

- 增加主题配置文档页面。
- 增加示例站点截图和部署指南。

长期：

- 抽成可复用 Astro theme template。
- 为内容 schema 做迁移说明和版本化。
