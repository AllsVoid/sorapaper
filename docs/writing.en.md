# Writing with SoraPaper

[SoraPaper](../README.md) · [中文](writing.md)

[Create content](#create-content) · [Drafts](#write-a-post) · [Series](#organize-your-posts) · [Links and citations](#link-posts-and-cite-sources) · [Tutorials](#revision-history-and-tutorials) · [Examples](#markdown-examples)

## Create content

Run `pnpm new --help` in the site directory to list the options. Each example creates one file. Add `--dry-run` to preview the path and contents. Existing files are never overwritten.

```bash
pnpm new post "Rainy streets" --mdx --lang en --slug notes/rainy-day --category Photography --tags "City,Rain" --translation-key rainy-day
pnpm new moment "A rainbow today" --lang en --mood Happy --summary "After the rain"
pnpm new photo "Sky outside the window" --src /covers/sky.svg --album summer --album-title Summer
pnpm new project "Journal" --description "A daily log" --tech "Astro,TypeScript"
pnpm new book "The Design of Everyday Things" --creator "Don Norman" --status current --rating 4.5
pnpm new movie "Perfect Days" --status finished
pnpm new music "Evening breeze" --note "For a walk"
pnpm new friend "Travel blog" --href https://example.org --description "Travel notes" --dry-run
```

- npm users can run `npm run new -- post "Title" --mdx`. In PowerShell use `npm.cmd run new -- post "Title" --mdx` so the shell forwards the separator. The same options work with `pnpm run cli new` and `npm run cli -- new`.
- Posts, moments, photos, projects and shelf items start as drafts. **Friend links have no draft field** and appear on the next build if you omit `--dry-run`. [Enable personal pages](configuration.en.md#personal-space) separately.
- Use `--slug` for a filename or nested path without the extension. Moments get timestamped filenames. Posts support `--series`, `--series-order`, `--series-total` and `--pinned`. Separate values for `--tags`, `--tech` and `--related` with commas.
- The photo title becomes alt text. Use `--live` for a paired video and `--exif` to opt into metadata. Supply existing media in `public/` or use remote URLs. The CLI only writes content files. For the shelf, `pnpm new collection "Name" --kind book` also accepts `movie` and `music`.

## Write a post

Create a draft with the site language and a slug derived from the title, or specify both explicitly. Existing files are never overwritten.

```bash
pnpm run new post "A quiet note" --lang en --slug notes/quiet
```

Edit `src/content/blog/notes/quiet.md`, fill in the description and body, then set `draft: false` to publish. Future dates do not delay publication. Use `draft: true` to keep unfinished posts out of pages, RSS, and search.

You can also write `.md` or `.mdx` files in `src/content/blog/` by hand. Start with these fields.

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

Set `lang` explicitly. Older posts without it still default to English. Dates and archive groups use UTC. Give translations the same `translationKey` and different slugs. Publish at most one post per language for each key. The build reports conflicting tag and series URLs so you can rename the affected entries.

## Write a moment

```bash
pnpm new moment "I finally finished setting up the blog" --lang en
```

This creates a timestamped Markdown draft in `src/content/moments/` with the supplied text as its body. Omit `--lang` to use the site language. [Enable moments](configuration.en.md#personal-space) and set `draft: false` to publish.

Moments have their own timeline and stay out of the post feed. The optional `summary` is public. Leave it out to use a sidebar excerpt that skips encrypted blocks. Sidebar links open the original moment in its language, even when shared without a language parameter.

## Organize your posts

- Open `/archive/` for the timeline or share `/archive/#series` to open the series view directly. Older `/series/` links still work. Set `series` on related posts and use `seriesOrder` to choose their reading order. Customize the view labels with `ui.<locale>.pages.timeline` and `ui.<locale>.nav.series`.
- The home feed defaults to six posts per page. Older entries start at `/page/2/`. The homepage lists up to three recent updates where `updatedDate` is later than `pubDate`.
- Browse `/categories/` from the sidebar or archive. An omitted `category` defaults to `Notes`. An empty string opts out.
- Each post can recommend up to three posts in its language, ranked by series, tags and category. Set `related: ["en-markdown-extended-code", "en-markdown-extended-images"]` to choose slugs in order, or `related: []` to hide recommendations.

## Link posts and cite sources

In Markdown and MDX, use `[[en-markdown-extended-code]]` to link to a published post by its slug, or `[[folder/slug#heading-id|Custom text]]` to link to a section with a custom label. The build and `pnpm run doctor` report missing posts and heading IDs in Wiki links. Omit the deployment prefix from local Markdown paths. With `site.base` set to `/posts`, use `/about/` for the About page because `/posts/about/` is treated as a post link.

Wiki links and ordinary Markdown links to published posts feed the article’s outgoing links and backlinks. Backlinks jump to where the link appears in the source post. Wiki link parsing and the article links panel are enabled by default. Set `article.wikiLinks` or `article.backlinks` to `false` in `sorapaper.ts` to turn off the corresponding feature.

Hover over a post link or focus it with the keyboard to preview the title, summary and publication date. Escape closes the preview. A tap opens the link directly. Set `article.linkPreview: false` in `sorapaper.ts` to disable previews independently of backlinks.

For citations, list sources under `references` in a post’s frontmatter and insert `:cite[source-id]` in the body. Citations are numbered in order of first use, with one reference entry per source. See the [English Markdown example](../src/content/blog/en-markdown-extended-preview.md) for both features.

## Revision history and tutorials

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

## Diagrams

Mermaid loads only on posts that use it. Diagrams render as they approach the viewport, with source text as a fallback. Scroll wide diagrams horizontally or open the enlarged view.

```md
:::mermaid[Publishing flow]
flowchart LR
  Draft --> Build --> Publish
:::
```

## Markdown examples

Copy a block from the example posts and preview it with `pnpm dev`.

- [Callouts, tabs, collapsible sections, Wiki links, and citations](../src/content/blog/en-markdown-extended-preview.md)
- [Shiki code windows, equations, footnotes, and diagrams](../src/content/blog/en-markdown-extended-code.md)
- [Responsive images, captions, credits, galleries, and Live Photos](../src/content/blog/en-markdown-extended-images.md)
- [Music and video embeds](../src/content/blog/en-markdown-extended-media.md)

Without scripts, carousel and stack galleries show every image and caption in order. If the Live Photo player fails to load, readers can still see the static image specified by `src`.

NetEase and QQ Music load track details first and request audio on play. If the service is unavailable or a platform restricts playback, readers can retry or follow the source link below the player. Playlists stop on the failed track. For `provider="local"`, omit `lyric` or supply inline LRC text.

Spotify, Bilibili and YouTube embeds also keep a link to the original page. To select a part or start time, use a URL such as `::video{src="https://www.bilibili.com/video/BV1B7411m7LV?p=2&t=90"}` or `::video{src="https://youtu.be/M7lc1UVf-VE?t=1m30s"}`. Check that the video has the requested part.

## Protected sections

Set `SORAPAPER_ENCRYPTION_KEY_DIARY` in the build environment for this example. The title is public. The source file contains the original text, so check who can read the repository.

```md
:::encrypted[Personal notes]{key="diary"}
This text appears after unlocking.
:::
```

Keep encrypted blocks separate and outside Mermaid diagrams. Nested blocks, footnote definitions and link definitions inside them fail the build. Use ordinary text and inline links. For older MDX posts, see the [upgrade warning](deployment.en.md#update-safely).

## Before publishing

```bash
pnpm run doctor
pnpm run build
pnpm preview
```

Keep `run` in `pnpm run doctor` to invoke the site's checks. Review links, translations, media, and search in the production preview. The share panel offers link copying, native sharing, SVG and PNG Open Graph downloads, and a WeChat QR code.

See [deployment](deployment.en.md) and the [development guide](development-guide.md) for more details.
