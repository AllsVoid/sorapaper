<h1 align="center">SoraPaper</h1>

<p align="center">一款中英双语的 Astro 博客主题，适合写长文、发随想、整理相册。</p>

<p align="center">
  <a href="https://sorapaper.yko.workers.dev/"><strong>在线演示</strong></a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="docs/configuration.md">配置</a> ·
  <a href="docs/writing.md">写作</a> ·
  <a href="docs/deployment.md">部署</a> ·
  <a href="README.md">English</a>
</p>

[![SoraPaper 首页，浅色英文桌面版与深色中文手机版](public/theme-preview.jpg)](https://sorapaper.yko.workers.dev/)

## 特性

- 用 [Wiki 链接](docs/writing.md#链接文章与引用资料)指向另一篇文章或其中一节。悬停可预览，点击反向链接可回到引用处。
- 开启[专注阅读](docs/configuration.md#阅读与搜索)可收起导航和目录，字号、行距和栏宽都能调。下次用同一浏览器打开首页，可以接着读。
- [随想](docs/writing.md#写随想)有独立时间线，演示站的首页侧栏显示最近 3 条。[个人空间](docs/configuration.md#个人空间)还可以展示实况照片、项目、书影音和写作统计。
- 在 [`sorapaper.ts`](sorapaper.ts) 里设置[首页布局](docs/configuration.md#首页与导航)和双语文案。四套配色都支持明暗模式，[正文和代码](docs/configuration.md#自定义外观)可用不同字体。
- 按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 搜索文章，macOS 用 <kbd>⌘</kbd> + <kbd>K</kbd>。构建时生成 Pagefind 索引、RSS、站点地图和文章分享图。

**在线示例**　[内容块与交互](https://sorapaper.yko.workers.dev/posts/markdown-extended-preview/) · [代码、公式与 Mermaid](https://sorapaper.yko.workers.dev/posts/markdown-extended-code/) · [实况照片与画廊](https://sorapaper.yko.workers.dev/posts/markdown-extended-images/) · [音乐与视频](https://sorapaper.yko.workers.dev/posts/markdown-extended-media/)

## 快速开始

推荐使用 Node.js 24 和 pnpm 11。选择一个新目录或空目录，创建带示例文章的站点。

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

打开 <http://localhost:4321>，在 `sorapaper.ts` 里修改站名、作者和导航。图片放在 `public/`，Markdown 和 MDX 文章放在 `src/content/blog/`。

也可以用 `pnpm create sorapaper-astro-theme@latest my-site` 建站。主题 1.6.11 起，在站点目录运行 `pnpm run cli` 或 `npm run cli` 可查看[常用命令](docs/deployment.md#常用命令)。

### 写第一篇文章

在站点目录另开一个终端，创建一篇中文草稿。

```bash
pnpm run new post "雨天的街道" --lang zh --slug notes/rain
```

在 `src/content/blog/notes/rain.md` 里填写 `description` 和正文。把 `draft` 改为 `false` 后，就能在 `/posts/notes/rain/` 预览文章。发布前在 `sorapaper.ts` 里设置 `site.url` 和 `site.base`。

```bash
pnpm run doctor
pnpm run build
pnpm preview
```

在预览页检查文章和搜索结果，再按[部署指南](docs/deployment.md#部署)发布 `dist/`。[写作指南](docs/writing.md#创建内容)里还有创建随想、照片和友链的命令。

---

[在线文档](https://github.com/AllsVoid/sorapaper/tree/master/docs) · [常用命令](docs/deployment.md#常用命令) · [更新日志](CHANGELOG.md) · [反馈](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [MIT](LICENSE)
