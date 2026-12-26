# SoraPaper

> A calm, content-first Astro blog theme for personal writing.

[中文文档](README.zh-CN.md) · [Report a bug](https://github.com/AllsVoid/sorapaper/issues/new/choose) · [Request a feature](https://github.com/AllsVoid/sorapaper/issues/new/choose)

## Theme preview

![SoraPaper theme preview](public/theme-preview.jpg)

The repository includes a complete, editable preview site. Start it locally and open <http://localhost:4321>:

```bash
pnpm install
pnpm dev
```

Explore the included examples:

- Home, archive with timeline and series views, tags, friends, and about pages.
- Extended Markdown examples at `/posts/markdown-extended-preview/`.
- Code, math, and Mermaid examples at `/posts/markdown-extended-code/`.
- Images, Live Photos, and galleries at `/posts/markdown-extended-images/`.
- Music and video embeds at `/posts/markdown-extended-media/`.

## Highlights

- **Static first.** Built with Astro, Content Collections, RSS, sitemap, and Pagefind-powered local search.
- **One place to customize.** Edit `sorapaper.ts` for site metadata, profile, colors, navigation, localized copy, and more.
- **Dynamic social images.** Each post can generate its own SVG and PNG Open Graph card; the share panel also offers link copying, native sharing, downloads, and a WeChat QR fallback.
- **Rich writing tools.** Typed frontmatter, Shiki code windows, math, footnotes, callouts, tabs, details, encrypted blocks, image galleries, music, and video.
- **Mermaid without the usual cost.** Mermaid loads only for articles that use it, then renders when a diagram approaches the viewport. Source remains as a fallback, wide diagrams scroll on small screens, and diagrams open in an accessible enlarged view.
- **Media that feels native.** Image blocks support captions, credits, links, responsive layout, galleries, and progressive Live Photo playback.
- **Ready for readers.** Light and dark modes, four color schemes, Chinese/English UI, clean URLs, accessible controls, and responsive layouts.

## Quick start

Requires Node.js 22.12+ and pnpm 11+.

```bash
npm create sorapaper-astro-theme@latest my-site
cd my-site
pnpm install
pnpm dev
```

The command creates a standalone, editable site; it does not add the theme as
a runtime dependency. To develop directly from the repository instead, clone
it and follow the same install and development commands.

Then open <http://localhost:4321> and start with:

- `sorapaper.ts` — site-wide configuration.
- `src/content/blog/` — Markdown and MDX posts.
- `public/` — images, media, and other static assets.

Shared pages start in `site.defaultLocale`. Direct article links use the article language. Set `colorSchemes` in cycling order, or keep just one to hide the switcher. Customize search errors and the close label with `error` and `ariaClose` under `ui.zh.search` and `ui.en.search`.

Run the production checks before deploying:

```bash
pnpm run check
pnpm run test
pnpm run build
```

## Homepage and navigation

Edit these top-level options in `sorapaper.ts`. Objects merge by field and arrays replace the entire list. Existing sites keep the original hero, navigation and six posts per page.

```ts
home: {
  postsPerPage: 8,
  hero: { enabled: true, artwork: false },
  sidebar: [
    "profile", "moments", "tags", "recentUpdates",
    { title: { zh: "精选", en: "Picks" }, markdown: "[Series](/archive/#series)" }
  ]
},
navigation: [
  "home", "archive", "categories", "projects", "about", "rss",
  { label: { zh: "代码", en: "Code" }, href: "https://github.com/", newTab: true }
],
```

- Use a positive integer for `postsPerPage`. Rebuild and replace the deployed output to retire obsolete pages. Set `hero.enabled` to `false` to start with the feed or disable only `artwork`.
- The default `sidebar` order is `profile`, `now`, `categories`, `recentUpdates`. Add `tags` for popular tags or `moments` for public notes when `space.moments` is enabled. Moments and recent updates show up to three items each on page one. Empty modules disappear. Use `[]` for a single column.
- Custom cards accept a string or a `{ zh, en }` pair for both `title` and `markdown`. Use paragraphs, lists, emphasis, inline code and links. Raw HTML is disabled. Keep headings, images and fenced code in articles.
- Navigation accepts `home`, `archive`, `categories`, `tags`, `series`, `about`, `friends`, `rss` and personal page names. Series opens the archive's series view. Disabled personal sections are omitted. An empty list keeps the brand and controls. Custom links take a shared or bilingual `label` and a site-root path, fragment, HTTP(S) or mailto URL. Omit the deployment prefix in site paths.

## Custom appearance

Try `colorSchemes: ["forest", "paper"]` to enable the bundled forest example. The first entry is the default. Keep one scheme to hide the switcher. Define your own palettes in `customSchemes`.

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

Use letters, numbers, underscores and hyphens in palette names. Both light and `dark` accept `primary`, `secondary`, `accent`, `background`, `backgroundSoft`, `text` and `muted` in `#RGB` or `#RRGGBB` format. Missing tokens keep the base value for that mode. Check text contrast in both modes. Use `sans`, `serif` and `mono` for font stacks. No fonts are downloaded automatically. Radius scale ranges from 0 to 2 and glass blur from 0 to 48 pixels. The system reduced-motion preference still applies.

## Article comments

Comments default to `provider: "none"`. Set up a service first, then add its public settings to `sorapaper.ts`.

```ts
comments: {
  provider: "giscus",
  giscus: { repo: "owner/repo", repoId: "REPO_ID", category: "Announcements", categoryId: "CATEGORY_ID" }
},
```

- Find repository and category IDs in [Giscus setup](https://giscus.app/).
- For Twikoo, use `provider: "twikoo"` and `twikoo: { envId: "https://comments.example.org" }` or a CloudBase environment ID.
- For Waline, use `provider: "waline"` and `waline: { serverURL: "https://comments.example.org" }`.

Third-party resources load only when a reader clicks the button. Failed loads can be retried. Threads use the article path including the deployment prefix. Translations have separate threads. Changing paths may require migrating discussions at the provider. Keep credentials out of the configuration. Third-party scripts run on the page and can access unlocked content. Set `comments: false` in the frontmatter of sensitive posts.

## Reading and search

These v1.2 options default to `true`, including on sites with older configuration files. Set individual fields to `false` in the corresponding object in `sorapaper.ts` to opt out.

| Setting | Reader controls |
| --- | --- |
| `article.readingPreferences` | Open Reading settings below the title to preview text size, spacing, column width, typeface and background or reset them. Focus mode hides site navigation, series and contents. Press Escape or select Exit focus to return. |
| `article.rememberProgress` | Continue the latest unfinished article from the homepage or clear the current language’s history. A direct visit offers to resume. Section links take priority. |
| `article.lightbox` | Click a regular or gallery image, or press Enter or Space on it. Swipe, press the arrow keys or use the buttons to browse. Escape closes the preview. Linked images and Live Photos keep their original behavior. |
| `search.rememberRecent` | Opening a result saves the search term. Clear the input to reuse or delete the last five searches. Search still works with history off. |

Use Ctrl + K (⌘ + K on macOS) to open search, Up and Down to move, Enter to open a result and Escape to close. Load more results in batches of eight. Run `pnpm run build` and `pnpm preview` to test the search index.

Preferences stay in the current browser, scoped to the deployment path. Focus mode lasts only for the current page. Reading and search histories are separate for each language. Progress stores up to 20 paths and reading percentages, dropping each article when you reach the end. Layout or content changes can shift the restored position. If storage is blocked, search and temporary reading adjustments still work.

## Personal space

Open **About** to browse the five optional sections. The example site enables all five. Existing configurations without `space` keep them off. To publish only photos and writing stats, replace the top-level `space` block in `sorapaper.ts` with this one.

```ts
space: { photos: true, stats: true, photoDownloads: false },
```

Each enabled section loads one `.md` file per item from its folder under `src/content/`. Copy the bundled examples, set `draft: true` to hide unfinished entries and run `pnpm run doctor`. Only moments use a Markdown body. Names, captions and descriptions accept a string or a pair such as `{ zh: 天空, en: Sky }`. Customize interface text in `ui.zh.space` and `ui.en.space`.

| Page | Folder | What to write |
| --- | --- | --- |
| `/moments/` | `moments/` | Give each note a `date` and optional `lang`, `mood`, `tags` and public `summary`. The language defaults to the site language. The sidebar falls back to mood, tags or date when a summary is missing. |
| `/photos/` | `photos/` | Set `src`, `alt` and `date`. Set `album: autumn` to create `/photos/autumn/`. Add an optional `albumTitle` or a paired `live` video. |
| `/projects/` | `projects/` | Supply `name` and `description`. Optional fields include `status` (active, paused, archived), `order` (ascending), `tech`, `cover`, `repository`, `demo` and `related`. |
| `/collections/` | `collections/` | Supply `name` and `kind` (book, movie, music). Add `creator`, `status` (planned, current, finished), `rating` (0–5), `date`, `note`, `cover`, `href` or `related`. |
| `/stats/` | Generated from posts | View monthly totals in UTC, public word counts, translation coverage, tags, categories, series and recent updates for the selected language. |

Use site-root paths for local files. For a local photo, opt in with `exif: true` to read camera, lens and exposure from its header at build time. Manually entered `camera`, `lens` and `exposure` take priority. GPS coordinates are excluded from the display. **Files in `public/` are served unchanged**, even when a photo is a draft or the download link is off. Remove sensitive metadata before uploading.

Project and shelf entries can link to posts with `related: [astro-theme-design]`. The theme looks up published translations by `translationKey`. Set `seriesTotal: 4` on one post per language to show a series target. Without a target, stats show only the published count. Word counts estimate visible prose after encryption, counting each Han character and each run of letters or digits. Code, diagrams and private blocks are excluded. RSS and search remain focused on articles.

## Write a post

Create a draft with the site language and a slug derived from the title, or specify both explicitly. Existing files are never overwritten.

```bash
pnpm run new post "A quiet note" --lang en --slug notes/quiet
pnpm run doctor
```

Edit `src/content/blog/notes/quiet.md`, fill in the description and body, then set `draft: false` to publish. Keep `run` in the doctor command to invoke the site's checks.

Create a Markdown file in `src/content/blog/`. This minimal frontmatter is enough:

```yaml
---
title: "A quiet note"
lang: en
description: "A short description for readers and search engines."
pubDate: 2026-07-17
category: "Life"
tags: ["Writing"]
---
```

Set `lang` explicitly. Older posts without it still default to English. Dates and archive groups use UTC. Publish at most one post per language for each `translationKey`. The build reports conflicting tag and series URLs so you can rename the affected entries.

Keep encrypted blocks separate. Nested blocks, footnote definitions and link definitions inside them fail the build. Write private notes as ordinary text and use inline links to keep their contents inside the block.

### Organize your posts

- Open `/archive/` for the timeline or share `/archive/#series` to open the series view directly. Older `/series/` links still work. Set `series` on related posts and use `seriesOrder` to choose their reading order. Customize the view labels with `ui.<locale>.pages.timeline` and `ui.<locale>.nav.series`.
- The home feed defaults to six posts per page. Older entries start at `/page/2/`. The homepage lists up to three recent updates where `updatedDate` is later than `pubDate`.
- Browse `/categories/` from the sidebar or archive. An omitted `category` defaults to `Notes`. An empty string opts out.
- Each post can recommend up to three posts in its language, ranked by series, tags and category. Set `related: ["en-markdown-extended-code", "en-markdown-extended-images"]` to choose slugs in order, or `related: []` to hide recommendations.

### Link posts and cite sources

In Markdown and MDX, use `[[en-markdown-extended-code]]` to link to a published post by its slug, or `[[folder/slug#heading-id|Custom text]]` to link to a section with a custom label. The build and `pnpm run doctor` report missing posts and heading IDs in Wiki links. Omit the deployment prefix from local Markdown paths. With `site.base` set to `/posts`, use `/about/` for the About page because `/posts/about/` is treated as a post link.

Wiki links and ordinary Markdown links to published posts feed the article’s outgoing links and backlinks. Backlinks jump to where the link appears in the source post. Wiki link parsing and the article links panel are enabled by default. Set `article.wikiLinks` or `article.backlinks` to `false` in `sorapaper.ts` to turn off the corresponding feature.

Hover over a post link or focus it with the keyboard to preview the title, summary and publication date. Escape closes the preview. A tap opens the link directly. Set `article.linkPreview: false` in `sorapaper.ts` to disable previews independently of backlinks.

For citations, list sources under `references` in a post’s frontmatter and insert `:cite[source-id]` in the body. Citations are numbered in order of first use, with one reference entry per source. See the [English Markdown example](src/content/blog/en-markdown-extended-preview.md) for both features.

### Revision history and tutorials

Add optional `revisions` to the frontmatter to show a collapsible history at the end of the post. Use a date on or after publication and a short plain-text summary. Entries appear newest first. The later of the latest revision and `updatedDate` drives the article date, recent updates and Open Graph modification time. RSS keeps the original publication date.

```yaml
revisions:
  - date: 2026-12-21
    summary: Added an example for subdirectory deployments.
```

Wrap ordered lists in `:::steps` and nested bullet lists in `:::filetree`. Both accept an optional title in brackets. A trailing slash marks an empty directory.

```md
:::steps[Preview a post]
1. Edit the draft.
2. Run `pnpm dev`.
:::

:::filetree[Project]
- src/
  - content/
- sorapaper.ts
:::
```

For supported images in `public/`, the build adds missing dimensions, lazy loading and asynchronous decoding to reduce layout shifts. Use root-relative paths such as `/covers/sky.svg`. Explicit sizes and remote images are left alone.

**Upgrading sites with encrypted MDX** — Earlier versions could expose the contents and inline passphrase of an MDX `:::encrypted` block. Rebuild and redeploy the site and search index, purge cached copies and replace any exposed secrets. Use environment variables for private passphrases.

### Diagrams

Use the built-in Mermaid directive for diagrams:

```md
:::mermaid[Publishing flow]
flowchart LR
  Draft --> Build --> Publish
:::
```

See the [development guide](docs/development-guide.md) for all frontmatter fields, configuration options, and Markdown extensions.

## Deploy

SoraPaper outputs a static site. Build it, then upload `dist/` to any static host:

```bash
pnpm run build
```

Before deployment, set the public address in `sorapaper.ts`:

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

For a GitHub Pages project site, use your account URL and repository path:

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

For Cloudflare Workers, keep `wrangler.jsonc` committed and deploy the built site with:

```bash
npx wrangler deploy
```

The Cloudflare build command is `pnpm run build`; the deployment command is `npx wrangler deploy`.

## Update safely

SoraPaper is a complete site starter, so keep your configuration and content separate from upstream changes.

When upgrading from the JavaScript configuration, merge any custom Astro settings into `astro.config.ts` and remove the old `astro.config.mjs` after reviewing the changes. Update custom imports of renamed Markdown plugins to use `.ts`. Your `sorapaper.ts`, content and pnpm commands stay the same.

1. Commit your site changes first.
2. Read [CHANGELOG.md](CHANGELOG.md).
3. Update the source, install the locked dependencies, and run checks:

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

If you began with `npm create`, put clean copies of the new and original templates next to your site in separate directories. Run the commands below from **the new template directory (1.5 or later)**.

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# Back up your site and review the preview before applying changes
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

The default is a dry run. With `--apply`, the tool adds new theme files and updates files that match the original template byte for byte. Without `--base`, it only adds missing files. If your site already includes the tool, run it there with `--template ../new-template` instead of `--site`. It preserves content, configuration, `public/`, package manifests and lockfiles. It never deletes files. Exit code 2 means some items still require manual review even if safe changes were applied. Exit code 1 signals an error. Writes are per file with no batch rollback. Review the diff, merge the reported changes, install dependencies and run `pnpm run doctor` and `pnpm run build` in your site.

## Bugs and feature requests

Use the GitHub forms so reports include the details needed to act on them:

- [Report a bug](https://github.com/AllsVoid/sorapaper/issues/new/choose) — include the version, environment, reproduction steps, expected result, and relevant logs.
- [Request a feature](https://github.com/AllsVoid/sorapaper/issues/new/choose) — explain the problem, proposed outcome, and alternatives considered.

Please search existing issues first and never include passwords, tokens, or other sensitive data.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the local preview |
| `pnpm run check` | Run Astro type and content checks |
| `pnpm run test` | Test post data, language switching and Markdown rendering |
| `pnpm run new post "Title"` | Create a Markdown draft |
| `pnpm run doctor` | Check configuration, content, internal links and local assets |
| `pnpm run upgrade:theme --help` | Show local template upgrade and preview options |
| `pnpm run build` | Create the production site in `dist/` |
| `pnpm run release:check` | Run the full npm release gate |

## More documentation

- [Development guide](docs/development-guide.md) — configuration, content model, and extension points.
- [Design handoff](docs/design-handoff.md) — visual and accessibility rules.
- [Changelog](CHANGELOG.md) — release notes and upgrade notes.
- [Legacy README](docs/legacy-readme.md) — the detailed configuration and extension reference kept from before the homepage was simplified.

## License

[MIT](LICENSE)

## Travel feature migration

Travel functionality has moved out of this theme. The `/travel/` routes, home-page travel cards, travel collection, bundled maps and sample entries have been removed. Move any existing travel content to the standalone project before upgrading. Remove `featureFlags` (including `travel` and `japanTravelMap`), `ui.*.nav.travel` and `ui.*.pages.travel*` overrides from older configurations. Blog post URLs and configuration merge behavior are unchanged.
