# Writing with SoraPaper

[SoraPaper](../README.md) · [中文](writing.md)

[Create content](#create-content) · [Drafts](#write-a-post) · [Moments](#write-a-moment) · [Series](#organize-your-posts) · [Links and citations](#link-posts-and-cite-sources) · [Tutorials](#revision-history-and-tutorials) · [Examples](#markdown-examples)

## Create content

Run `pnpm new --help` in the site directory to see the options. Each command writes one file and leaves existing files alone. Add `--dry-run` to preview the path and contents without writing.

```bash
pnpm new post "Rainy streets" --mdx --lang en --slug notes/rainy-day --category Photography --tags "City,Rain" --translation-key rainy-day
pnpm new moment "A rainbow today" --lang en --mood Happy --summary "After the rain"
pnpm new photo "Sky outside the window" --src /covers/sky.svg --album summer --album-title Summer
pnpm new project "Journal" --description "A daily log" --tech "Astro,TypeScript"
pnpm new book "The Design of Everyday Things" --creator "Don Norman" --status current --rating 4.5
pnpm new movie "Perfect Days" --status finished --slug perfect-days-review
pnpm new music "Evening breeze" --note "For a walk"
pnpm new friend "Travel blog" --href https://example.org --description "Travel notes" --dry-run
```

With npm, replace `pnpm new` with `npm run new --`, as in `npm run new -- post "Title" --mdx`. In PowerShell, use `npm.cmd run new -- post "Title" --mdx` to preserve the separator. The same options work with `pnpm run cli new` and `npm run cli -- new`.

- **Friend links go public on the next build.** The example only previews the file. Remove `--dry-run` to create it. All other entries start as drafts. [Enable personal pages](configuration.en.md#personal-space) separately.
- Use `--slug` for a filename or nested path without the extension. Moments use timestamps and don't accept `--slug`. Separate values for `--tags`, `--tech` and `--related` with commas.
- Pin a post with `--pinned`. For a series, use `--series` for its name, `--series-order` for the post’s position and `--series-total` for the planned number of posts.
- The photo title becomes alt text. Use `--live` for a paired video and `--exif` to read camera settings. The CLI only writes entry files. Put media in `public/` or use remote URLs.
- You can also add a shelf item with `pnpm new collection "Name" --kind book`. The other choices for `--kind` are `movie` and `music`.

## Write a post

The CLI uses the site language and derives a slug from the title unless you specify them. Add `--mdx` to create an MDX file.

```bash
pnpm run new post "A quiet note" --lang en --slug notes/quiet
```

Write the description and body in `src/content/blog/notes/quiet.md`. The dev server hides drafts. Set `draft: false` to preview `/posts/notes/quiet/` and include the post in the next build, RSS feed and search index. A future date won't delay publication.

If you write a `.md` or `.mdx` file by hand in `src/content/blog/`, include `lang` or the theme will treat it as English.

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

Dates and archive groups use UTC. Give translations the same `translationKey` and different slugs. Publish at most one post per language for each key. The build reports conflicting tag and series URLs.

## Write a moment

```bash
pnpm new moment "I finally finished setting up the blog" --lang en
```

This creates a timestamped Markdown draft in `src/content/moments/` with the supplied text as its body. Omit `--lang` to use the site language. [Enable moments](configuration.en.md#personal-space) and set `draft: false` to publish.

Moments appear on `/moments/`, outside the homepage post feed. The [homepage sidebar](configuration.en.md#homepage-and-navigation) displays `summary` publicly. Omit it to show up to 55 characters of public text, skipping encrypted blocks.

To share a moment, copy its link from the sidebar. Even without `?lang=en`, a link to an English moment opens it in English and leaves the reader’s saved language unchanged.

## Organize your posts

- `/archive/` opens the timeline. Share `/archive/#series` to open the series view. Older `/series/` links still work. Change the labels in `ui.<locale>.pages.timeline` and `ui.<locale>.nav.series`.
- Give posts in a series the same `series` name and number them from `seriesOrder: 1`. Set `seriesTotal: 4` on one published post per language to show progress. The total must cover all published posts in that language.
- The homepage shows six posts per page by default. Page two starts at `/page/2/`. Use `pinned: true` to keep a post at the top. The Recent updates card lists up to three posts whose `updatedDate` is later than `pubDate`.
- Browse `/categories/` from the sidebar or archive. An omitted `category` defaults to `Notes`. An empty string opts out.
- Each post can recommend up to three posts in its language, ranked by series, tags and category. Set `related: ["en-markdown-extended-code", "en-markdown-extended-images"]` to choose slugs in order, or `related: []` to hide recommendations.

## Link posts and cite sources

In Markdown or MDX, use `[[en-markdown-extended-code]]` to link to a published post by slug. Use `[[folder/slug#heading-id|Custom text]]` to link to a section with a custom label. The build and `pnpm run doctor` report missing posts and headings.

Omit the deployment prefix from local Markdown paths. If `site.base` is `/posts`, link to `/about/` for the About page. The theme treats `/posts/about/` as a post link.

The links panel lists published posts you link to with Wiki links or ordinary Markdown links. Backlinks take readers to the first mention in the source post. The panel skips self-links, drafts and links inside code or encrypted blocks. To disable Wiki links or the panel, set `article.wikiLinks` or `article.backlinks` to `false` in `sorapaper.ts`.

Hover over a post link or focus it with the keyboard to preview the title, summary and publication date. Escape closes the preview. A tap opens the link directly. Set `article.linkPreview: false` in `sorapaper.ts` to disable previews independently of backlinks.

List sources under `references` in the frontmatter. Give each source a unique `id`, a `title` and an HTTP(S) `url`. You can include `author` and `year`. Cite a source with `:cite[source-id]` in the body. Citations follow the order of first use and reuse the same number for each source. See the [English Markdown example](../src/content/blog/en-markdown-extended-preview.md).

## Revision history and tutorials

Use `revisions` in the frontmatter for a collapsible history at the end of a post. Give each entry a date on or after publication and a short public summary in plain text. The newest entry appears first. The later of the last revision date and `updatedDate` sets the update date on the post, in recent updates and in Open Graph metadata. RSS keeps the publication date.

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

Keep `run` in `pnpm run doctor` to run the site checks. The command checks post fields, duplicate URLs, translations, local links, public assets and encryption settings. It skips external requests, MDX execution and links inside encrypted blocks. Errors set exit code 1. Warnings alone leave it at 0.

Check links, translations, media and search in the production preview. Readers can copy a link, use the system share menu, download an Open Graph card as SVG or PNG, or scan a WeChat QR code.

[Deploy `dist/`](deployment.en.md#deploy) · [Development guide](development-guide.md)
