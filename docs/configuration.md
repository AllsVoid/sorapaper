# SoraPaper 主题配置

[SoraPaper](../README.zh-CN.md) · [English](configuration.en.md)

配置写在站点根目录的 [`sorapaper.ts`](../sorapaper.ts)。对象按字段合并，数组整组替换。下方代码只列出要改的字段。

[首页与导航](#首页与导航) · [自定义外观](#自定义外观) · [文章评论](#文章评论) · [阅读与搜索](#阅读与搜索) · [个人空间](#个人空间)

## 站点与语言

- `site` 设置站名和简介，`author` 设置作者、头像和社交链接。正式网址与子目录见[部署指南](deployment.md#部署)。
- 首页等公共页面默认使用 `site.defaultLocale`，直达文章时使用文章语言。`ui.zh` 和 `ui.en` 分别设置中英文文案。
- `footer.startedAt` 设置建站时间，留空可隐藏运行时长。备案信息填在 `footer.icp.number`、`footer.publicSecurity.number` 和 `footer.publicSecurity.href`。
- `codeBlocks.copyButton` 控制复制按钮，`codeBlocks.lineNumbers` 控制行号。工具栏跟随文章或随想的语言，随想未指定语言时使用 `site.defaultLocale`。

| 文案位置 | 可修改的字段 |
| --- | --- |
| `ui.zh.search`、`ui.en.search` | `error` 为搜索错误提示，`ariaClose` 为关闭按钮的无障碍名称。 |
| `ui.zh.article`、`ui.en.article` | 无法访问剪贴板时显示 `copyManually`，二维码加载失败时显示 `qrUnavailable`。两种情况都可手动复制链接。 |
| `ui.zh.code`、`ui.en.code` | `source` 为源码链接文字，代码围栏内的 `linkText` 优先。`copy` 和 `copyLabel` 分别为复制按钮的文字和无障碍名称，`expand` 和 `collapse` 为展开和收起提示。 |

## 首页与导航

默认显示导航和首屏介绍，每页 6 篇文章。手机上点菜单按钮展开导航。

```ts
home: {
  postsPerPage: 8,
  momentsLimit: 3,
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

- `postsPerPage` 填正整数。调整后重新构建并替换整个部署目录，以免保留旧分页。首屏介绍只在第一页显示。`hero.enabled: false` 隐藏整段介绍，`artwork: false` 只隐藏纸飞机。
- 在 `ui.zh` 和 `ui.en` 中用 `hero.eyebrow` 设置标题上方的小字，空字符串表示省略。用 `hero.chips` 设置兴趣词，`[]` 可隐藏。用 `home.pinned` 设置首页置顶图钉的无障碍名称。
- `home.sidebar` 按数组顺序显示卡片。示例站依次显示 `profile`、`now`、`moments`、`categories` 和 `recentUpdates`。`now` 的内容在顶层 `now` 里改，热门标签用 `tags`。空卡片自动隐藏，`[]` 改为单栏。随想和最近更新只在第一页显示，最近更新最多 3 篇。
- 开启 `space.moments` 并在 `home.sidebar` 中加入 `"moments"`。侧栏只显示当前语言的随想，条数由 `home.momentsLimit` 设置，填正整数，默认 3。有随想时，手机上会在「最新文章」旁显示入口。用 `ui.zh.sidebar.browseAllMoments` 修改「查看全部随想」文案。
- 卡片的 `title` 和 `markdown` 均接受字符串或 `{ zh, en }`。正文支持段落、列表、强调、行内代码和链接。原始 HTML 不生效，图片、标题、代码块等复杂内容请写进文章。
- 导航可用 `home`、`archive`、`categories`、`tags`、`series`、`about`、`friends`、`rss` 和个人空间页面名。系列指向归档内的系列视图。未开启的个人页面会自动隐藏。`navigation: []` 保留站名与操作按钮。自定义链接的 `label` 支持双语，`href` 支持站内根路径、锚点、HTTP(S) 或邮件地址。站内路径从 `/` 开始，省略部署前缀。

## 自定义外观

`appearance.glassBlur` 默认值为 12px。升级时保留原配置中的值，包括 0 和 18px。

`colorSchemes` 按列表顺序切换配色，第一项为默认值。用 `["forest", "paper"]` 可优先使用示例中的 `forest`。只保留一项就会隐藏切换按钮。自定义配色写在 `customSchemes` 里。

```ts
customSchemes: {
  moss: {
    primary: "#38715c", background: "#f4f8f5", backgroundSoft: "#e3f1ec",
    dark: { primary: "#95d5b2", background: "#12241f", backgroundSoft: "#19372d" }
  }
},
colorSchemes: ["moss", "paper"],
appearance: {
  fonts: {
    site: '"HarmonyOS Sans", "HarmonyOS Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    mono: '"Maple Mono", "Maple Mono NF CN", "Maple Mono CN", "Maple Mono NF", Consolas, monospace'
  },
  radiusScale: 0.8, glassBlur: 12, reduceMotion: true
},
```

配色名称使用字母、数字、下划线或连字符。亮色和 `dark` 分别支持 `primary`、`secondary`、`accent`、`background`、`backgroundSoft`、`text`、`muted`，颜色写成 `#RGB` 或 `#RRGGBB`。未指定的颜色沿用当前明暗模式的基础值。发布前检查两种模式下的文字对比度。圆角倍率范围为 0–2，玻璃模糊为 0–48 像素。系统的减少动态效果偏好始终有效。

### 字体

`appearance.fonts.site` 统一导航、标题、页面和文章正文。`mono` 单独控制行内代码、代码块、文件名和文件树。示例优先使用 HarmonyOS Sans 和 Maple Mono，同时支持 HarmonyOS Sans SC 与 Maple Mono NF CN。浏览器按列表从左到右匹配本机字体，主题不会自动下载字体。

未设置 `site` 时，主题依次尝试已配置的 `sans`、`serif` 和内置无衬线字体。`sans` 和 `serif` 也是「阅读设置」中的备选字体。读者已保存的选择继续生效，选「默认」可让正文跟随站点字体，其他设置不变。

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

下列选项默认开启，旧配置也适用。把对应字段设为 `false` 即可关闭。

| 配置项 | 读者可用的操作 |
| --- | --- |
| `article.readingPreferences` | 从文章标题下的「阅读设置」调整字号、行距、栏宽、字体和背景，预览摘要或恢复默认。专注阅读会收起站点导航、系列和目录，按 Esc 或点「退出专注」即可恢复。 |
| `article.rememberProgress` | 首页可继续最近一篇未读完的文章，也可清除当前语言的记录。直接打开文章时可选择回到上次位置，带章节锚点的链接优先定位到该章节。 |
| `article.lightbox` | 点击普通图片或画廊图片，或聚焦后按 Enter、空格放大。左右滑动、按方向键或使用按钮切图，按 Esc 关闭。链接图片和实况照片保留原有交互。 |
| `search.rememberRecent` | 打开搜索结果时记录关键词，搜索框为空时可复用或清除最近 5 条。关闭记录后仍可正常搜索。 |

按 Ctrl + K（macOS 为 ⌘ + K）打开搜索。上下键移动焦点，Enter 打开结果，Esc 关闭。每次显示 8 条，可加载更多。

`pnpm dev` 会在首次搜索时为已发布的文章生成临时索引。文章较多时，首次查询可能需要稍等。发布前运行 `pnpm run build` 和 `pnpm preview` 验证正式索引，部署时包含 `dist/pagefind/` 目录。

设置只保存在当前浏览器，专注模式只对当前页面生效。不同部署路径分别存储，阅读进度和搜索记录还按语言区分。每种语言最多保留 20 篇文章的路径和正文阅读比例，读到底会移除该篇。排版或内容变化可能使恢复位置略有偏差。浏览器阻止存储时仍可临时调整排版和搜索。

## 个人空间

示例站在「关于」页列出全部五个模块。省略 `space` 时全部关闭。若只展示相册和统计，把 `sorapaper.ts` 顶层的 `space` 换成下面这行。

```ts
space: { photos: true, stats: true, photoDownloads: false },
```

用[创建命令](writing.md#创建内容)或复制 `src/content/` 下的示例文件。每条记录用一个 `.md` 文件，只有随想需要写正文。`draft: true` 隐藏草稿。名称、图片说明和简介可以用字符串或 `{ zh: 天空, en: Sky }`。界面文案在 `ui.zh.space` 和 `ui.en.space` 中调整。发布前运行 `pnpm run doctor`。

| 页面 | 目录 | 填写方式 |
| --- | --- | --- |
| [随想](writing.md#写随想) `/moments/` | `moments/` | 必填 `date`。可选 `lang`、`mood`、`tags` 和首页公开摘要 `summary`。语言默认跟随站点设置。未填摘要时截取加密处理后的公开正文，最多 55 个字符。没有公开文字时显示心情、标签或日期。 |
| 相册 `/photos/` | `photos/` | 必填 `src`、`alt` 和 `date`。填写 `album: autumn` 会生成 `/photos/autumn/`，可用 `albumTitle` 命名。实况照片用 `live` 指定配对视频。 |
| 项目 `/projects/` | `projects/` | 必填 `name` 和 `description`。可选 `status`（active、paused、archived）、`order`（升序）、`tech`、`cover`、`repository`、`demo` 和 `related`。 |
| 书影音 `/collections/` | `collections/` | 必填 `name` 和 `kind`（book、movie、music）。可选 `creator`、`status`（planned、current、finished）、`rating`（0–5 分）、`date`、`note`、`cover`、`href` 和 `related`。 |
| 写作统计 `/stats/` | 从文章生成 | 按界面语言展示每月发布量、公开字数、翻译覆盖率、标签、分类、系列进度和最近更新。月份按 UTC 划分。 |

本地资源填写以 `/` 开头的站内路径。单张本地照片设置 `exif: true` 后，构建时会尝试从文件头提取相机、镜头和曝光参数，手填的 `camera`、`lens`、`exposure` 优先。页面不会展示 GPS 信息。**`public/` 中的文件会原样公开**，即使标记为草稿或关闭原图下载入口，也请在上传前自行移除敏感元数据。

项目和书影音用 `related: [astro-theme-design]` 关联文章。这里填文章的 slug，主题会按 `translationKey` 查找当前语言的公开译文。

每个系列按语言各选一篇公开文章填写 `seriesTotal: 4`，即可显示进度。省略时只显示已发布篇数。字数统计只计算公开正文，汉字按单字计，其他连续字母或数字计为一词。代码、图表和加密块不计入。RSS 和搜索只收录博客文章。
