<h1 align="center">SoraPaper</h1>

<p align="center">An Astro blog theme for long reads, daily notes, and photo albums in English and Chinese.</p>

<p align="center">
  <a href="https://sorapaper.yko.workers.dev/"><strong>Demo</strong></a> ·
  <a href="#quick-start">Start</a> ·
  <a href="docs/configuration.en.md">Configure</a> ·
  <a href="docs/writing.en.md">Write</a> ·
  <a href="docs/deployment.en.md">Deploy</a> ·
  <a href="README.zh-CN.md">中文</a>
</p>

[![SoraPaper in light mode on desktop and dark mode on mobile, with English and Chinese homepages](public/theme-preview.jpg)](https://sorapaper.yko.workers.dev/)

## Highlights

- **Connect your posts.** [Wiki links](docs/writing.en.md#link-posts-and-cite-sources) take readers to a specific section. Backlinks bring them back to the passage that cited it.
- **Read at your own pace.** Switch to [focus mode](docs/configuration.en.md#reading-and-search), adjust the typography, and resume from the homepage in the same browser. [Code block controls](docs/configuration.en.md#site-and-language) follow the language of each post.
- **Share life between posts.** Your [personal space](docs/configuration.en.md#personal-space) brings together [moments](docs/writing.en.md#write-a-moment), Live Photos, projects, a media shelf, and writing stats.
- **Make the homepage yours.** [Configure the paper plane, navigation and sidebar](docs/configuration.en.md#homepage-and-navigation) and edit the bilingual copy in [`sorapaper.ts`](sorapaper.ts). All four palettes support light and dark modes. [Set a shared site font and a separate code font](docs/configuration.en.md#custom-appearance).
- **Search a static site.** Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to search with Pagefind. Each build also generates RSS, a sitemap, and social cards. Readers can [copy the article link](docs/configuration.en.md#site-and-language) if sharing fails.

**Live examples** · [Content blocks](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-preview/) · [Code, math, and Mermaid](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-code/) · [Live Photos and galleries](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-images/) · [Music and video](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-media/)

## Quick start

With Node.js 22.12+ and pnpm 11+ installed, create a standalone site with sample posts.

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

Open <http://localhost:4321>. Edit the site name, author, and navigation in `sorapaper.ts`. Put images in `public/` and Markdown or MDX posts in `src/content/blog/`.

You can also start with `pnpm create sorapaper-astro-theme@latest my-site`. After installation, run `pnpm run cli` or `npm run cli` to see the [author commands](docs/writing.en.md#create-content).

### Write your first post

Open a second terminal in the site directory and create a draft.

```bash
pnpm run new post "Rainy streets" --lang en --slug notes/rain
```

Edit `src/content/blog/notes/rain.md` and fill in the description and body. When you're ready to publish, set `draft: false` and configure `site.url` and `site.base` in `sorapaper.ts`.

```bash
pnpm run doctor
pnpm run build
pnpm preview
```

Check the post and search results in the preview, then [deploy the `dist/` directory](docs/deployment.en.md#deploy).

---

[Docs](https://github.com/AllsVoid/sorapaper/tree/master/docs) · [Commands](docs/deployment.en.md#commands) · [Changelog](CHANGELOG.md) · [Feedback](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [MIT](LICENSE)
