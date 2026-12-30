<h1 align="center">SoraPaper</h1>

<p align="center">An Astro blog theme for long reads, short notes and photo albums in English and Chinese.</p>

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

- [Wiki links](docs/writing.en.md#link-posts-and-cite-sources) point to a post or a section. Hover to preview the post or follow a backlink to the passage that cited it.
- [Focus mode](docs/configuration.en.md#reading-and-search) hides the navigation and table of contents. Readers can adjust the text size, spacing and column width, then resume from the homepage in the same browser.
- [Moments](docs/writing.en.md#write-a-moment) have their own timeline. The demo sidebar shows the latest three. Your [personal space](docs/configuration.en.md#personal-space) can also display Live Photos, projects, a media shelf and writing stats.
- Edit [`sorapaper.ts`](sorapaper.ts) to change the [homepage artwork, navigation and sidebar](docs/configuration.en.md#homepage-and-navigation) or the text in either language. All four palettes have light and dark modes. You can [choose separate fonts for text and code](docs/configuration.en.md#custom-appearance).
- Press <kbd>Ctrl</kbd> + <kbd>K</kbd> (⌘ + K on macOS) to search posts. Each build generates a Pagefind index, RSS feed, sitemap and social cards.

**Live examples** · [Content blocks](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-preview/) · [Code, math, and Mermaid](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-code/) · [Live Photos and galleries](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-images/) · [Music and video](https://sorapaper.yko.workers.dev/posts/en-markdown-extended-media/)

## Quick start

We recommend Node.js 24 and pnpm 11. Choose a new or empty directory for your site and its sample posts.

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

Open <http://localhost:4321>. Edit the site name, author, and navigation in `sorapaper.ts`. Put images in `public/` and Markdown or MDX posts in `src/content/blog/`.

You can also start with `pnpm create sorapaper-astro-theme@latest my-site`. On SoraPaper 1.6.11 or later, run `pnpm run cli` or `npm run cli` in the site directory to list the [available commands](docs/deployment.en.md#commands).

### Write your first post

In a second terminal, create an English draft from the site directory.

```bash
pnpm run new post "Rainy streets" --lang en --slug notes/rain
```

Fill in `description` and write the post in `src/content/blog/notes/rain.md`. Set `draft: false` to preview it at `/posts/notes/rain/`. Before publishing, set `site.url` and `site.base` in `sorapaper.ts`.

```bash
pnpm run doctor
pnpm run build
pnpm preview
```

Check the post and search results in the preview, then [deploy `dist/`](docs/deployment.en.md#deploy). For other content types, see the [writing guide](docs/writing.en.md#create-content).

---

[Docs](https://github.com/AllsVoid/sorapaper/tree/master/docs) · [Commands](docs/deployment.en.md#commands) · [Changelog](CHANGELOG.md) · [Feedback](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [MIT](LICENSE)
