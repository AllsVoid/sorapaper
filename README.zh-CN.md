<h1 align="center">SoraPaper</h1>

<p align="center">一个中英双语的 Astro 博客主题，适合写长文、发动态、用相册记录日常。</p>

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

- **把文章串起来。** 用 [Wiki 链接](docs/writing.md#链接文章与引用资料)指向另一篇文章的某一节。读者可以预览目标文章，也能沿反向链接回到引用处。
- **长文可以慢慢读。** [专注模式](docs/configuration.md#阅读与搜索)收起导航和侧栏。读者可以调整字号、行距和栏宽，下次在同一浏览器打开首页就能接着读。[代码块工具栏](docs/configuration.md#站点与语言)随文章语言切换。
- **给日常留个位置。** [写随想](docs/writing.md#写随想)，在[个人空间](docs/configuration.md#个人空间)整理实况照片、展示项目和书影音。写作统计随文章发布自动更新。
- **自己设计首页。** 在 [`sorapaper.ts`](sorapaper.ts) 里[设置纸飞机插画、导航与侧栏](docs/configuration.md#首页与导航)，并调整双语文案。四套内置配色都支持明暗模式。可以[统一全站字体并单独设置代码字体](docs/configuration.md#自定义外观)。
- **静态站点也能全文搜索。** 构建时生成 Pagefind 索引、RSS、站点地图和文章分享图。读者按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 即可搜索。分享失败时可以[手动复制文章链接](docs/configuration.md#站点与语言)。

**在线示例**　[内容块与交互](https://sorapaper.yko.workers.dev/posts/markdown-extended-preview/) · [代码、公式与 Mermaid](https://sorapaper.yko.workers.dev/posts/markdown-extended-code/) · [实况照片与画廊](https://sorapaper.yko.workers.dev/posts/markdown-extended-images/) · [音乐与视频](https://sorapaper.yko.workers.dev/posts/markdown-extended-media/)

## 快速开始

需要 Node.js 22.12+ 和 pnpm 11+。用下面的命令创建一个包含示例文章的独立站点。

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

打开 <http://localhost:4321>，在 `sorapaper.ts` 中修改站名、作者和导航。图片放在 `public/`，Markdown 和 MDX 文章放在 `src/content/blog/`。

也可用 `pnpm create sorapaper-astro-theme@latest my-site` 创建站点。安装依赖后，运行 `pnpm run cli` 或 `npm run cli` 查看[内容创建命令](docs/writing.md#创建内容)。

### 写第一篇文章

在站点目录另开一个终端，创建草稿。

```bash
pnpm run new post "雨天的街道" --lang zh --slug notes/rain
```

编辑 `src/content/blog/notes/rain.md`，补全 `description` 和正文。准备发布时将 `draft` 改为 `false`，在 `sorapaper.ts` 中设置 `site.url` 和 `site.base`。

```bash
pnpm run doctor
pnpm run build
pnpm preview
```

在预览站点检查文章和搜索结果，按[部署指南](docs/deployment.md#部署)发布 `dist/` 目录。

---

[在线文档](https://github.com/AllsVoid/sorapaper/tree/master/docs) · [常用命令](docs/deployment.md#常用命令) · [更新日志](CHANGELOG.md) · [反馈](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [MIT](LICENSE)
